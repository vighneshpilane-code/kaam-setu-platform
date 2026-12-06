import crypto from "node:crypto";
import { isDemoMode } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hashRequestFingerprint } from "@/lib/security/audit";

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes after 5 bad tries
const MAX_OTP_ATTEMPTS = 5;

interface OtpChallengeRecord {
  phoneHash: string;
  otpHmac: string;
  expiresAtMs: number;
  attempts: number;
  lockedUntilMs: number | null;
  lastSentAtMs: number;
}

const globalForOtp = globalThis as unknown as {
  __kaamSetuOtpStore?: Map<string, OtpChallengeRecord>;
};

function getOtpMap(): Map<string, OtpChallengeRecord> {
  if (!globalForOtp.__kaamSetuOtpStore) {
    globalForOtp.__kaamSetuOtpStore = new Map();
  }
  return globalForOtp.__kaamSetuOtpStore;
}

function getOtpSecret(): string {
  const configured = process.env.CSRF_SECRET;
  if (configured && configured.length >= 16 && !configured.includes("change-me")) {
    return configured;
  }
  if (process.env.NODE_ENV === "production" && !isDemoMode()) {
    throw new Error("CSRF_SECRET must be set (>=16 chars) in live production mode.");
  }
  return configured || "kaamsetu-otp-hmac-secret-2026";
}

export function normalizeOtpIdentifier(
  rawIdentifier: string,
  channel: "phone" | "email" = "phone"
): string {
  const cleaned = rawIdentifier.replace(/\s+/g, "");
  return channel === "email" ? `email:${cleaned.toLowerCase()}` : cleaned;
}

export function hashPhoneKey(identifierOrPhone: string): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(identifierOrPhone.replace(/\s+/g, ""))
    .digest("hex");
}

export function hashOtpValue(phoneHash: string, otp: string): string {
  return crypto.createHmac("sha256", getOtpSecret()).update(`${phoneHash}:${otp}`).digest("hex");
}

export async function issueOtpChallenge(params: {
  phoneE164?: string;
  identifier?: string;
  channel?: "phone" | "email";
  otp: string;
  ip?: string | null;
  nowMs?: number;
}): Promise<
  | { ok: true; cooldownSeconds: number; expiresInSeconds: number }
  | { ok: false; reason: string; retryAfterSeconds: number }
> {
  const now = params.nowMs ?? Date.now();
  const channel = params.channel ?? "phone";
  const rawId = params.identifier ?? params.phoneE164 ?? "";
  const normalizedId = normalizeOtpIdentifier(rawId, channel);
  const phoneHash = hashPhoneKey(normalizedId);
  const store = getOtpMap();
  const existing = store.get(phoneHash);

  if (existing?.lockedUntilMs && existing.lockedUntilMs > now) {
    const retryAfterSeconds = Math.ceil((existing.lockedUntilMs - now) / 1000);
    return {
      ok: false,
      reason: `Too many failed OTP attempts. Locked for ${retryAfterSeconds}s.`,
      retryAfterSeconds,
    };
  }

  if (existing && now - existing.lastSentAtMs < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAtMs)) / 1000);
    return {
      ok: false,
      reason: `Please wait ${wait}s before requesting another OTP.`,
      retryAfterSeconds: wait,
    };
  }

  const record: OtpChallengeRecord = {
    phoneHash,
    otpHmac: hashOtpValue(phoneHash, params.otp),
    expiresAtMs: now + OTP_TTL_MS,
    attempts: 0,
    lockedUntilMs: null,
    lastSentAtMs: now,
  };
  store.set(phoneHash, record);

  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      await admin.from("auth_otp_challenges").upsert({
        phone_hash: phoneHash,
        channel,
        otp_hmac: record.otpHmac,
        expires_at: new Date(record.expiresAtMs).toISOString(),
        attempts: 0,
        locked_until: null,
        last_sent_at: new Date(now).toISOString(),
        ip_hash: hashRequestFingerprint(params.ip),
      });
    } catch {
      // ignore if migration 0005 not applied yet
    }
  }

  return { ok: true, cooldownSeconds: 30, expiresInSeconds: 300 };
}

export async function verifyOtpChallenge(params: {
  phoneE164?: string;
  identifier?: string;
  channel?: "phone" | "email";
  otp: string;
  nowMs?: number;
}): Promise<{
  ok: boolean;
  locked?: boolean;
  attemptsRemaining?: number;
  retryAfterSeconds?: number;
  error?: string;
}> {
  const now = params.nowMs ?? Date.now();
  const channel = params.channel ?? "phone";
  const rawId = params.identifier ?? params.phoneE164 ?? "";
  const normalizedId = normalizeOtpIdentifier(rawId, channel);
  const phoneHash = hashPhoneKey(normalizedId);
  const store = getOtpMap();
  const record = store.get(phoneHash);

  if (!record) {
    return { ok: false, error: "Please request an OTP first." };
  }

  if (record.lockedUntilMs && record.lockedUntilMs > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntilMs - now) / 1000);
    return {
      ok: false,
      locked: true,
      attemptsRemaining: 0,
      retryAfterSeconds,
      error: `Account temporarily locked after ${MAX_OTP_ATTEMPTS} failed tries. Retry in ${retryAfterSeconds}s.`,
    };
  }

  if (now > record.expiresAtMs) {
    store.delete(phoneHash);
    return { ok: false, error: "OTP expired (5m limit). Request a fresh OTP." };
  }

  const candidateHmac = hashOtpValue(phoneHash, params.otp.trim());
  const valid =
    candidateHmac.length === record.otpHmac.length &&
    crypto.timingSafeEqual(Buffer.from(candidateHmac), Buffer.from(record.otpHmac));

  if (!valid) {
    record.attempts += 1;
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      record.lockedUntilMs = now + LOCKOUT_MS;
      return {
        ok: false,
        locked: true,
        attemptsRemaining: 0,
        retryAfterSeconds: Math.ceil(LOCKOUT_MS / 1000),
        error: "Too many wrong OTP attempts. Locked for 5 minutes.",
      };
    }
    return {
      ok: false,
      attemptsRemaining: MAX_OTP_ATTEMPTS - record.attempts,
      error: `Invalid OTP. ${MAX_OTP_ATTEMPTS - record.attempts} attempt(s) remaining.`,
    };
  }

  // Single-use consumption prevents OTP replay attacks
  store.delete(phoneHash);
  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      await admin.from("auth_otp_challenges").delete().eq("phone_hash", phoneHash);
    } catch {
      // ignore
    }
  }

  return { ok: true };
}
