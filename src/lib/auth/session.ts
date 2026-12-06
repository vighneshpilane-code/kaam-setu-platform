import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { demoStore } from "@/lib/demo/store";
import type { DemoSession } from "@/lib/types";

const SESSION_COOKIE = "kaamsetu_session";

function getHmacSecret(): string {
  return process.env.CSRF_SECRET || "kaamsetu-demo-session-secret-2026";
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getHmacSecret()).update(payloadB64).digest("base64url");
}

export function encodeSessionToken(session: DemoSession): string {
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function decodeSessionToken(token: string | undefined): DemoSession | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;
  const expected = signPayload(payloadB64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as DemoSession;
  } catch {
    return null;
  }
}

export async function getActiveSession(): Promise<DemoSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  return decodeSessionToken(raw);
}

export async function setActiveSessionCookie(session: DemoSession): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, encodeSessionToken(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearActiveSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Resolves a demo account (worker or customer) by phone or role preset.
 */
export function resolveSessionForPhone(params: {
  phoneE164: string;
  role: "worker" | "customer";
  displayName?: string;
  locale?: DemoSession["locale"];
  authMethod?: DemoSession["authMethod"];
}): DemoSession {
  const cleanPhone = params.phoneE164.replace(/\s+/g, "");
  if (params.role === "customer") {
    const existingCustomer = SEED_CUSTOMERS.find((c) => c.phoneE164 === cleanPhone) ?? SEED_CUSTOMERS[0]!;
    return {
      userId: existingCustomer.id,
      role: "customer",
      displayName: params.displayName?.trim() || existingCustomer.name,
      phoneE164: cleanPhone,
      locale: params.locale ?? "en",
      dpdpConsentAt: new Date().toISOString(),
      authMethod: params.authMethod ?? "demo",
    };
  }

  const workers = demoStore.getWorkers();
  const matchedWorker =
    workers.find((w) => w.phoneE164 === cleanPhone) ?? workers[0]!;

  return {
    userId: matchedWorker.profileId,
    role: "worker",
    displayName: params.displayName?.trim() || matchedWorker.displayName,
    phoneE164: cleanPhone,
    workerId: matchedWorker.id,
    workerCode: matchedWorker.workerCode,
    locale: params.locale ?? "hi",
    dpdpConsentAt: new Date().toISOString(),
    authMethod: params.authMethod ?? "demo",
  };
}
