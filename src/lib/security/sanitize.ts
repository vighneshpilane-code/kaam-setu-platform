/**
 * Sanitizes user-provided text to strip dangerous script/HTML fragments
 * before storing or rendering in untrusted contexts.
 */
export function sanitizePlainText(input: string, maxLen = 1000): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * Validates same-origin CSRF protection for state-changing Route Handlers.
 */
export function assertSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser / same-origin server call
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

import type { DemoSession, WorkerProfile } from "@/lib/types";

export function maskPhone(phone?: string): string {
  if (!phone) return "Hidden until hire";
  const clean = phone.replace(/\s+/g, "");
  if (clean.length < 4) return "••••";
  return `${clean.slice(0, 3)}•••••${clean.slice(-4)}`;
}

/**
 * Strips sensitive identity fields (`ekycLast4`, `email`, and `phoneE164` when not
 * unlocked via an accepted hire) before serializing worker profiles to viewers.
 */
export function sanitizeWorkerForViewer(
  worker: WorkerProfile,
  session: DemoSession | null,
  canViewPhone: boolean
): WorkerProfile {
  const isOwner = Boolean(session && session.userId === worker.profileId);
  return {
    ...worker,
    phoneE164: canViewPhone ? worker.phoneE164 : maskPhone(worker.phoneE164),
    ekycLast4: isOwner ? worker.ekycLast4 : null,
    email: isOwner ? worker.email : undefined,
  };
}
