import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  requireSession,
  resolveSessionForIdentity,
  setActiveSessionCookie,
} from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";

const WEBAUTHN_CHALLENGE_COOKIE = "kaamsetu_webauthn_challenge";

interface RegisteredPasskey {
  credentialId: string;
  userId: string;
  role: "worker" | "customer";
  phoneE164: string;
  email?: string;
  displayName: string;
  publicKeySpkiB64: string;
  createdAt: string;
}

const globalForPasskeys = globalThis as unknown as {
  __kaamSetuPasskeys?: Map<string, RegisteredPasskey>;
};

function getPasskeyStore(): Map<string, RegisteredPasskey> {
  if (!globalForPasskeys.__kaamSetuPasskeys) {
    globalForPasskeys.__kaamSetuPasskeys = new Map();
  }
  return globalForPasskeys.__kaamSetuPasskeys;
}

function getWebAuthnSecret(): string {
  const configured = process.env.CSRF_SECRET;
  if (configured && configured.length >= 16 && !configured.includes("change-me")) {
    return configured;
  }
  if (process.env.NODE_ENV === "production" && !isDemoMode()) {
    throw new Error("CSRF_SECRET must be set (>=16 chars) in live production mode.");
  }
  return configured || "kaamsetu-webauthn-secret-2026";
}

function signChallenge(payloadB64: string): string {
  return crypto.createHmac("sha256", getWebAuthnSecret()).update(payloadB64).digest("base64url");
}

const registerSchema = z.object({
  action: z.literal("register"),
  credentialId: z.string().min(8).max(512),
  publicKeySpkiB64: z.string().min(32).max(2048),
  challenge: z.string().min(10),
});

const loginSchema = z.object({
  action: z.literal("login"),
  credentialId: z.string().min(8).max(512),
  challenge: z.string().min(10),
  clientDataJSONB64: z.string().min(10),
  authenticatorDataB64: z.string().min(10),
  signatureB64: z.string().min(16),
});

const passkeyBodySchema = z.discriminatedUnion("action", [registerSchema, loginSchema]);

function readAndConsumeChallenge(
  rawCookie: string | undefined,
  submittedChallenge: string
): { ok: true } | { ok: false; error: string } {
  if (!rawCookie || !rawCookie.includes(".")) {
    return { ok: false, error: "Missing or expired passkey challenge." };
  }
  const [payloadB64, sig] = rawCookie.split(".");
  if (!payloadB64 || !sig) {
    return { ok: false, error: "Malformed passkey challenge cookie." };
  }
  const expectedSig = signChallenge(payloadB64);
  if (
    sig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
  ) {
    return { ok: false, error: "Tampered passkey challenge." };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      challenge: string;
      exp: number;
    };
    if (Date.now() > parsed.exp || parsed.challenge !== submittedChallenge) {
      return { ok: false, error: "Invalid or expired passkey challenge." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Corrupt passkey challenge." };
  }
}

export async function GET() {
  const challenge = crypto.randomBytes(24).toString("base64url");
  const payload = { challenge, exp: Date.now() + 5 * 60 * 1000 };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signed = `${payloadB64}.${signChallenge(payloadB64)}`;

  const store = await cookies();
  store.set(WEBAUTHN_CHALLENGE_COOKIE, signed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });

  return NextResponse.json({
    challenge,
    rpName: "KAAM-SETU Work Passport",
  });
}

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }
  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");
  const rl = checkRateLimit(`webauthn:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many passkey attempts. Retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = passkeyBodySchema.parse(await request.json());
    const cookieStore = await cookies();
    const challengeCheck = readAndConsumeChallenge(
      cookieStore.get(WEBAUTHN_CHALLENGE_COOKIE)?.value,
      body.challenge
    );
    cookieStore.delete(WEBAUTHN_CHALLENGE_COOKIE);

    if (!challengeCheck.ok) {
      return NextResponse.json({ error: challengeCheck.error }, { status: 401 });
    }

    const passkeys = getPasskeyStore();

    if (body.action === "register") {
      // Passkey enrollment requires an already OTP-authenticated session so attackers
      // can never bind their own key to another worker/customer's phone or email.
      const auth = await requireSession();
      if ("error" in auth) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
      }
      // Validate SPKI EC public key format upfront
      crypto.createPublicKey({
        key: Buffer.from(body.publicKeySpkiB64, "base64url"),
        format: "der",
        type: "spki",
      });

      passkeys.set(body.credentialId, {
        credentialId: body.credentialId,
        userId: auth.session.userId,
        role: auth.session.role,
        phoneE164: auth.session.phoneE164,
        email: auth.session.email,
        displayName: auth.session.displayName,
        publicKeySpkiB64: body.publicKeySpkiB64,
        createdAt: new Date().toISOString(),
      });

      await recordSecurityEvent({
        actorId: auth.session.userId,
        actorRole: auth.session.role,
        eventType: "auth.webauthn_registered",
        targetType: "passkey",
        targetId: body.credentialId.slice(0, 16),
        ip,
        userAgent: ua,
        outcome: "allowed",
      });

      return NextResponse.json({ ok: true, registered: true });
    }

    // Login verifies both server-registered credential binding AND cryptographic ECDSA signature
    const registered = passkeys.get(body.credentialId);
    if (!registered) {
      await recordSecurityEvent({
        eventType: "auth.webauthn_unknown_credential",
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json(
        { error: "Passkey not recognized. Sign in via OTP once to register your device passkey." },
        { status: 401 }
      );
    }

    const clientDataBuf = Buffer.from(body.clientDataJSONB64, "base64url");
    const clientData = JSON.parse(clientDataBuf.toString("utf8")) as {
      type?: string;
      challenge?: string;
      origin?: string;
    };
    const host = request.headers.get("host");
    if (
      clientData.type !== "webauthn.get" ||
      clientData.challenge !== body.challenge ||
      (host && clientData.origin && new URL(clientData.origin).host !== host)
    ) {
      await recordSecurityEvent({
        actorId: registered.userId,
        eventType: "auth.webauthn_clientdata_mismatch",
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json({ error: "Invalid WebAuthn clientData binding." }, { status: 401 });
    }

    const authDataBuf = Buffer.from(body.authenticatorDataB64, "base64url");
    const sigBuf = Buffer.from(body.signatureB64, "base64url");
    const clientDataHash = crypto.createHash("sha256").update(clientDataBuf).digest();
    const signedBytes = Buffer.concat([authDataBuf, clientDataHash]);
    const publicKeyObj = crypto.createPublicKey({
      key: Buffer.from(registered.publicKeySpkiB64, "base64url"),
      format: "der",
      type: "spki",
    });

    const sigValid = crypto.verify("sha256", signedBytes, publicKeyObj, sigBuf);
    if (!sigValid) {
      await recordSecurityEvent({
        actorId: registered.userId,
        eventType: "auth.webauthn_invalid_signature",
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json(
        { error: "Cryptographic Passkey signature invalid." },
        { status: 401 }
      );
    }

    const { session, isNewWorker } = resolveSessionForIdentity({
      channel: registered.email && !registered.phoneE164 ? "email" : "phone",
      phoneE164: registered.phoneE164,
      email: registered.email,
      role: registered.role,
      displayName: registered.displayName,
      authMethod: "webauthn",
    });
    const saved = await setActiveSessionCookie(session);
    await recordSecurityEvent({
      actorId: saved.userId,
      actorRole: saved.role,
      eventType: "auth.webauthn_login",
      ip,
      userAgent: ua,
      outcome: "allowed",
    });

    return NextResponse.json({
      ok: true,
      credentialId: body.credentialId,
      session: saved,
      isNewWorker,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "WebAuthn verification failed" },
      { status: 400 }
    );
  }
}
