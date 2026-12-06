import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isDemoMode } from "@/lib/env";

export const CSRF_COOKIE_NAME = "kaamsetu_csrf";
export const CSRF_HEADER_NAME = "x-kaamsetu-csrf";

function getCsrfSecret(): string {
  const configured = process.env.CSRF_SECRET;
  if (configured && configured.length >= 16 && !configured.includes("change-me")) {
    return configured;
  }
  if (process.env.NODE_ENV === "production" && !isDemoMode()) {
    throw new Error("CSRF_SECRET must be set (>=16 chars) in live production mode.");
  }
  return configured || "kaamsetu-dev-csrf-secret-rotate-in-prod-2026";
}

function signCsrfNonce(nonce: string): string {
  return crypto.createHmac("sha256", getCsrfSecret()).update(nonce).digest("base64url");
}

export function createCsrfToken(): string {
  const nonce = crypto.randomBytes(24).toString("base64url");
  return `${nonce}.${signCsrfNonce(nonce)}`;
}

export function verifyCsrfTokenFormat(token: string | undefined | null): boolean {
  if (!token || !token.includes(".")) return false;
  const [nonce, sig] = token.split(".");
  if (!nonce || !sig) return false;
  const expected = signCsrfNonce(nonce);
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

export async function ensureCsrfCookie(): Promise<string> {
  const store = await cookies();
  const existing = store.get(CSRF_COOKIE_NAME)?.value;
  if (verifyCsrfTokenFormat(existing)) return existing!;

  const token = createCsrfToken();
  store.set(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return token;
}

function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/**
 * Verifies same-origin Fetch Metadata + Origin/Host AND Double-Submit CSRF token.
 */
export function verifyCsrfRequest(request: Request): { ok: boolean; reason?: string } {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) {
    return { ok: false, reason: "Cross-site fetch rejected by Fetch Metadata policy." };
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return { ok: false, reason: "Origin mismatch." };
      }
    } catch {
      return { ok: false, reason: "Malformed origin header." };
    }
  }

  const headerToken = request.headers.get(CSRF_HEADER_NAME);
  const cookieToken = parseCookieValue(request.headers.get("cookie"), CSRF_COOKIE_NAME);

  if (!verifyCsrfTokenFormat(headerToken) || !verifyCsrfTokenFormat(cookieToken)) {
    return { ok: false, reason: "Missing or invalid CSRF token." };
  }

  if (headerToken!.length !== cookieToken!.length) {
    return { ok: false, reason: "CSRF token mismatch." };
  }

  const match = crypto.timingSafeEqual(Buffer.from(headerToken!), Buffer.from(cookieToken!));
  if (!match) {
    return { ok: false, reason: "CSRF double-submit mismatch." };
  }

  return { ok: true };
}
