import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AuditOutcome = "allowed" | "blocked" | "locked" | "failed";

export interface SecurityAuditEntry {
  readonly id: string;
  readonly actorId: string | null;
  readonly actorRole: string;
  readonly eventType: string;
  readonly targetType?: string;
  readonly targetId?: string;
  readonly ipHash: string;
  readonly uaHash: string;
  readonly outcome: AuditOutcome;
  readonly details: Readonly<Record<string, unknown>>;
  readonly createdAt: string;
}

const globalForAudit = globalThis as unknown as {
  __kaamSetuAuditLogs?: SecurityAuditEntry[];
};

function getAuditStore(): SecurityAuditEntry[] {
  if (!globalForAudit.__kaamSetuAuditLogs) {
    globalForAudit.__kaamSetuAuditLogs = [];
  }
  return globalForAudit.__kaamSetuAuditLogs;
}

export function hashRequestFingerprint(raw: string | null | undefined): string {
  const val = (raw || "unknown").trim();
  return crypto.createHash("sha256").update(val).digest("hex").slice(0, 16);
}

export function getClientIpFromRequest(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

/**
 * Append-only audit logger: entries are frozen in memory and dual-written to
 * Supabase's immutable security_audit_logs table when configured.
 */
export async function recordSecurityEvent(params: {
  actorId?: string | null;
  actorRole?: string;
  eventType: string;
  targetType?: string;
  targetId?: string;
  ip?: string | null;
  userAgent?: string | null;
  outcome: AuditOutcome;
  details?: Record<string, unknown>;
}): Promise<SecurityAuditEntry> {
  const entry: SecurityAuditEntry = Object.freeze({
    id: `aud-${crypto.randomUUID()}`,
    actorId: params.actorId ?? null,
    actorRole: params.actorRole || "anonymous",
    eventType: params.eventType,
    targetType: params.targetType,
    targetId: params.targetId,
    ipHash: hashRequestFingerprint(params.ip),
    uaHash: hashRequestFingerprint(params.userAgent),
    outcome: params.outcome,
    details: Object.freeze({ ...(params.details ?? {}) }),
    createdAt: new Date().toISOString(),
  });

  const store = getAuditStore();
  store.unshift(entry);
  if (store.length > 500) store.length = 500;

  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      await admin.from("security_audit_logs").insert({
        actor_id: entry.actorId,
        actor_role: entry.actorRole,
        event_type: entry.eventType,
        target_type: entry.targetType ?? null,
        target_id: entry.targetId ?? null,
        ip_hash: entry.ipHash,
        ua_hash: entry.uaHash,
        outcome: entry.outcome,
        details: entry.details,
      });
    } catch {
      // Non-fatal if running offline or before migration 0005
    }
  }

  return entry;
}

export function listSecurityEventsForActor(actorId: string, limit = 15): SecurityAuditEntry[] {
  return getAuditStore()
    .filter((e) => e.actorId === actorId)
    .slice(0, limit);
}
