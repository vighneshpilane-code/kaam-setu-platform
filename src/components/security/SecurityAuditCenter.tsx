"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, Lock, LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatDateLocalized } from "@/lib/format";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { DemoSession } from "@/lib/types";

interface AuditRow {
  id: string;
  eventType: string;
  outcome: "allowed" | "blocked" | "locked" | "failed";
  ipHash: string;
  createdAt: string;
}

export function SecurityAuditCenter({ session }: { session: DemoSession }) {
  const router = useRouter();
  const [events, setEvents] = useState<AuditRow[]>([]);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/audit", { credentials: "same-origin" });
        if (res.ok) {
          const json = (await res.json()) as { events?: AuditRow[] };
          if (json.events) setEvents(json.events);
        }
      } catch {
        // ignore offline
      }
    })();
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await secureFetch("/api/auth/otp", { method: "DELETE" });
      router.push("/auth");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Card className="border-2 border-[var(--ks-teal)]/30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="teal">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Security & Privacy Center
          </Badge>
          <h2 className="mt-1.5 text-lg font-extrabold">Active Session & Immutable Audit Log</h2>
          <p className="text-xs text-[var(--ks-text-secondary)]">
            Protected by HttpOnly HMAC-SHA256 + UA binding, JTI revocation, Double-Submit CSRF,
            and Postgres column/state triggers.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {signingOut ? "Revoking Session..." : "Sign Out & Revoke Token"}
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <Badge tone="success">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Role: {session.role.toUpperCase()}
        </Badge>
        <Badge tone="neutral">
          <KeyRound className="h-3 w-3" aria-hidden="true" />
          Auth: {session.authMethod.toUpperCase()}
        </Badge>
        {session.jti && (
          <Badge tone="neutral">JTI: {session.jti.slice(0, 8)}…</Badge>
        )}
      </div>

      <div className="mt-4 space-y-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--ks-text-secondary)]">
          Recent Security Events ({events.length})
        </h3>
        {events.length === 0 ? (
          <p className="rounded-xl bg-[var(--ks-bg-subtle)] p-2.5 text-xs text-[var(--ks-text-secondary)]">
            Authenticated session verified. New security events appear here in real time.
          </p>
        ) : (
          <div className="max-h-48 space-y-1.5 overflow-y-auto">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] px-3 py-2 text-xs"
              >
                <span className="font-mono font-bold">{ev.eventType}</span>
                <div className="flex items-center gap-2">
                  <Badge tone={ev.outcome === "allowed" ? "success" : "danger"}>
                    {ev.outcome}
                  </Badge>
                  <span className="text-[11px] text-[var(--ks-text-secondary)]">
                    IP#{ev.ipHash.slice(0, 6)} · {formatDateLocalized(ev.createdAt, "en")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
