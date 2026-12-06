"use client";

import React from "react";
import { Link } from "@/i18n/navigation";
import { Badge, Card } from "@/components/ui/Primitives";
import type { SmartMatchHit } from "@/components/workers/useWorkerDiscovery";

export function SmartMatchResults({ matches }: { matches: SmartMatchHit[] }) {
  return (
    <section aria-labelledby="smart-match-heading" className="space-y-3">
      <h2 id="smart-match-heading" className="text-xl font-extrabold text-[var(--ks-teal-strong)]">
        Top {matches.length} AI Smart Matches
      </h2>
      <div className="grid gap-3">
        {matches.map((m, idx) => (
          <Card key={m.worker.id} className="border-2 border-[var(--ks-saffron)]/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="saffron">
                    #{idx + 1} Match · {m.totalScore}%
                  </Badge>
                  <Badge tone="teal">Trust {m.worker.trustScore}/100</Badge>
                </div>
                <h3 className="mt-1 text-lg font-extrabold">{m.worker.displayName}</h3>
                <p className="text-sm font-semibold text-[var(--ks-teal)]">
                  Why this match: {m.whyMatch}
                </p>
              </div>
              <Link
                href={`/workers/${m.worker.workerCode}`}
                className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-4 text-sm font-bold text-white"
              >
                Open Passport
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2 text-center text-[11px] font-bold">
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                Semantic {m.breakdown.semanticPct}%
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                Proximity {m.breakdown.distancePct}%
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                Avail {m.breakdown.availabilityPct}%
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                Trust {m.breakdown.trustPct}%
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                Rating {m.breakdown.ratingPct}%
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
