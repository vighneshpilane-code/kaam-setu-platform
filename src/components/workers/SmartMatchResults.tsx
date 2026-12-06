"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge, Card } from "@/components/ui/Primitives";
import type { SmartMatchHit } from "@/components/workers/useWorkerDiscovery";

export function SmartMatchResults({ matches }: { matches: SmartMatchHit[] }) {
  const t = useTranslations("discovery");

  return (
    <section aria-labelledby="smart-match-heading" className="space-y-3">
      <h2 id="smart-match-heading" className="text-xl font-extrabold text-[var(--ks-teal-strong)]">
        {t("topMatchesHeading", { count: matches.length })}
      </h2>
      <div className="grid gap-3">
        {matches.map((m, idx) => (
          <Card key={m.worker.id} className="border-2 border-[var(--ks-saffron)]/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="saffron">
                    {t("matchBadge", { rank: idx + 1, score: m.totalScore })}
                  </Badge>
                  <Badge tone="teal">{t("trustBadge", { score: m.worker.trustScore })}</Badge>
                </div>
                <h3 className="mt-1 text-lg font-extrabold">{m.worker.displayName}</h3>
                <p className="text-sm font-semibold text-[var(--ks-teal)]">
                  {t("whyMatch", { reason: m.whyMatch })}
                </p>
              </div>
              <Link
                href={`/workers/${m.worker.workerCode}`}
                className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-4 text-sm font-bold text-white"
              >
                {t("openPassport")}
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center text-[11px] font-bold sm:grid-cols-5">
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                {t("statSemantic", { pct: m.breakdown.semanticPct })}
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                {t("statProximity", { pct: m.breakdown.distancePct })}
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                {t("statAvail", { pct: m.breakdown.availabilityPct })}
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                {t("statTrust", { pct: m.breakdown.trustPct })}
              </div>
              <div className="rounded-lg bg-[var(--ks-bg-subtle)] p-1.5">
                {t("statRating", { pct: m.breakdown.ratingPct })}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
