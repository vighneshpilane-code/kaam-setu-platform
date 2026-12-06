import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { demoStore } from "@/lib/demo/store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { DemoSession } from "@/lib/types";

const SESSION_COOKIE = "kaamsetu_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

const globalForRevoked = globalThis as unknown as {
  __kaamSetuRevokedJtis?: Map<string, number>;
};

function getRevokedJtiMap(): Map<string, number> {
  if (!globalForRevoked.__kaamSetuRevokedJtis) {
    globalForRevoked.__kaamSetuRevokedJtis = new Map();
  }
  return globalForRevoked.__kaamSetuRevokedJtis;
}

function getHmacSecret(): string {
  return process.env.CSRF_SECRET || "kaamsetu-demo-session-secret-2026";
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getHmacSecret()).update(payloadB64).digest("base64url");
}

export function computeUserAgentHash(ua: string | null | undefined): string {
  return crypto
    .createHash("sha256")
    .update((ua || "unknown-ua").slice(0, 120))
    .digest("hex")
    .slice(0, 16);
}

export async function revokeSessionJti(
  jti: string,
  profileId?: string,
  expUnix?: number
): Promise<void> {
  const expMs = (expUnix ? expUnix * 1000 : Date.now() + SESSION_TTL_SECONDS * 1000);
  getRevokedJtiMap().set(jti, expMs);

  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      await admin.from("revoked_sessions").upsert({
        jti,
        profile_id: profileId ?? null,
        expires_at: new Date(expMs).toISOString(),
      });
    } catch {
      // non-fatal when running demo mode
    }
  }
}

export function isSessionJtiRevoked(jti?: string): boolean {
  if (!jti) return false;
  const expMs = getRevokedJtiMap().get(jti);
  if (!expMs) return false;
  if (Date.now() > expMs) {
    getRevokedJtiMap().delete(jti);
    return false;
  }
  return true;
}

export function encodeSessionToken(session: DemoSession): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullSession: DemoSession = {
    ...session,
    jti: session.jti || crypto.randomUUID(),
    iat: session.iat || nowSec,
    exp: session.exp || nowSec + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(fullSession), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function decodeSessionToken(
  token: string | undefined,
  expectedUaHash?: string
): DemoSession | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;
  const expected = signPayload(payloadB64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as DemoSession;
    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp && nowSec > parsed.exp) return null;
    if (isSessionJtiRevoked(parsed.jti)) return null;
    if (expectedUaHash && parsed.uaHash && parsed.uaHash !== expectedUaHash) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getActiveSession(): Promise<DemoSession | null> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  const ua = headerStore.get("user-agent");
  const uaHash = ua ? computeUserAgentHash(ua) : undefined;
  return decodeSessionToken(raw, uaHash);
}

/**
 * Enforces authenticated session + optional role requirement (RBAC).
 */
export async function requireSession(
  requiredRole?: "worker" | "customer"
): Promise<{ session: DemoSession } | { error: string; status: 401 | 403 }> {
  const session = await getActiveSession();
  if (!session) {
    return { error: "Authentication required. Please sign in with Phone OTP.", status: 401 };
  }
  if (requiredRole && session.role !== requiredRole) {
    return {
      error: `Access denied: ${requiredRole} role required for this action.`,
      status: 403,
    };
  }
  return { session };
}

export async function setActiveSessionCookie(session: DemoSession): Promise<DemoSession> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const ua = headerStore.get("user-agent");
  const nowSec = Math.floor(Date.now() / 1000);
  const fullSession: DemoSession = {
    ...session,
    jti: session.jti || crypto.randomUUID(),
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    uaHash: ua ? computeUserAgentHash(ua) : session.uaHash,
  };

  cookieStore.set(SESSION_COOKIE, encodeSessionToken(fullSession), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return fullSession;
}

export async function clearActiveSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const existing = decodeSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (existing?.jti) {
    await revokeSessionJti(existing.jti, existing.userId, existing.exp);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export function resolveSessionForPhone(params: {
  phoneE164: string;
  role: "worker" | "customer";
  displayName?: string;
  locale?: DemoSession["locale"];
  authMethod?: DemoSession["authMethod"];
}): { session: DemoSession; isNewWorker: boolean } {
  const cleanPhone = params.phoneE164.replace(/\s+/g, "");

  if (params.role === "customer") {
    const existingCustomer = SEED_CUSTOMERS.find((c) => c.phoneE164 === cleanPhone);
    const customerId =
      existingCustomer?.id ??
      `10000000-0000-4000-8000-${crypto.createHash("sha256").update(cleanPhone).digest("hex").slice(0, 12)}`;
    return {
      isNewWorker: false,
      session: {
        userId: customerId,
        role: "customer",
        displayName: params.displayName?.trim() || existingCustomer?.name || `Customer (${cleanPhone.slice(-4)})`,
        phoneE164: cleanPhone,
        locale: params.locale ?? "en",
        dpdpConsentAt: new Date().toISOString(),
        authMethod: params.authMethod ?? "otp",
      },
    };
  }

  const workers = demoStore.getWorkers();
  const matchedWorker = workers.find((w) => w.phoneE164 === cleanPhone);

  if (!matchedWorker) {
    const newProfileId = `20000000-0000-4000-8000-${crypto
      .createHash("sha256")
      .update(cleanPhone)
      .digest("hex")
      .slice(0, 12)}`;
    return {
      isNewWorker: true,
      session: {
        userId: newProfileId,
        role: "worker",
        displayName: params.displayName?.trim() || `New Worker (${cleanPhone.slice(-4)})`,
        phoneE164: cleanPhone,
        locale: params.locale ?? "hi",
        dpdpConsentAt: new Date().toISOString(),
        authMethod: params.authMethod ?? "otp",
      },
    };
  }

  return {
    isNewWorker: false,
    session: {
      userId: matchedWorker.profileId,
      role: "worker",
      displayName: params.displayName?.trim() || matchedWorker.displayName,
      phoneE164: cleanPhone,
      workerId: matchedWorker.id,
      workerCode: matchedWorker.workerCode,
      locale: params.locale ?? matchedWorker.languages[0] ?? "hi",
      dpdpConsentAt: new Date().toISOString(),
      authMethod: params.authMethod ?? "otp",
    },
  };
}
