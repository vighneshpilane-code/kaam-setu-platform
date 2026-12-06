import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveSessionForPhone, setActiveSessionCookie } from "@/lib/auth/session";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";

const WEBAUTHN_CHALLENGE_COOKIE = "kaamsetu_webauthn_challenge";

function signChallenge(payloadB64: string): string {
  const secret = process.env.CSRF_SECRET || "kaamsetu-webauthn-secret-2026";
  return crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

const passkeySchema = z.object({
  action: z.enum(["register", "login"]),
  phoneE164: z.string().trim().regex(/^\+?[1-9]\d{7,14}$/),
  role: z.enum(["worker", "customer"]).default("worker"),
  credentialId: z.string().min(4),
  challenge: z.string().min(10),
});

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

  try {
    const body = passkeySchema.parse(await request.json());
    const store = await cookies();
    const rawCookie = store.get(WEBAUTHN_CHALLENGE_COOKIE)?.value;
    if (!rawCookie || !rawCookie.includes(".")) {
      return NextResponse.json({ error: "Missing or expired passkey challenge." }, { status: 401 });
    }

    const [payloadB64, sig] = rawCookie.split(".");
    const expectedSig = signChallenge(payloadB64!);
    if (
      !sig ||
      sig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
    ) {
      return NextResponse.json({ error: "Tampered passkey challenge." }, { status: 401 });
    }

    const parsed = JSON.parse(Buffer.from(payloadB64!, "base64url").toString("utf8")) as {
      challenge: string;
      exp: number;
    };
    if (Date.now() > parsed.exp || parsed.challenge !== body.challenge) {
      return NextResponse.json({ error: "Invalid or expired passkey challenge." }, { status: 401 });
    }

    // Consume single-use challenge to prevent replay
    store.delete(WEBAUTHN_CHALLENGE_COOKIE);

    const { session, isNewWorker } = resolveSessionForPhone({
      phoneE164: body.phoneE164,
      role: body.role,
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
