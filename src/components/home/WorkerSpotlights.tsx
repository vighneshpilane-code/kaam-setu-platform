"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Lock,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TradeIcon } from "@/components/icons/TradeIcons";
import { formatInr } from "@/lib/format";
import {
  computeSpotlightCohortStats,
  filterSpotlightsByTrade,
  type SpotlightWorker,
} from "@/lib/home/spotlights";
import type { LocaleCode, TradeType } from "@/lib/types";

interface WorkerSpotlightsProps {
  spotlights: SpotlightWorker[];
  locale: LocaleCode;
  isAuthenticated: boolean;
}

export function WorkerSpotlights({
  spotlights,
  locale,
  isAuthenticated,
}: WorkerSpotlightsProps) {
  const t = useTranslations();
  const [selectedTrade, setSelectedTrade] = useState<TradeType | "all">("all");
  const [showAll, setShowAll] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const availableTrades = useMemo(() => {
    const seen = new Set<TradeType>();
    const list: TradeType[] = [];
    for (const w of spotlights) {
      if (!seen.has(w.primaryTrade)) {
        seen.add(w.primaryTrade);
        list.push(w.primaryTrade);
      }
    }
    return list;
  }, [spotlights]);

  const filtered = useMemo(
    () => filterSpotlightsByTrade(spotlights, selectedTrade),
    [spotlights, selectedTrade]
  );

  const visibleWorkers =
    selectedTrade === "all" && !showAll ? filtered.slice(0, 3) : filtered;

  const stats = useMemo(
    () => computeSpotlightCohortStats(spotlights),
    [spotlights]
  );

  const toggleBreakdown = (workerId: string) => {
    setExpandedIds((prev) => ({ ...prev, [workerId]: !prev[workerId] }));
  };

  if (spotlights.length === 0) return null;

  return (
    <section
      aria-labelledby="worker-spotlights-heading"
      data-testid="worker-spotlights-section"
      className="scroll-mt-24 space-y-5"
    >
      {/* Editorial Section Header + Quantitative Proof Summary */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-bold tracking-wide text-[var(--ks-teal-strong)]">
            {t("spotlights.kicker")}
          </p>
          <h2
            id="worker-spotlights-heading"
            className="text-xl font-extrabold tracking-tight text-balance sm:text-2xl"
          >
            {t("spotlights.heading")}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ks-text-secondary)]">
            {t("spotlights.subheading")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[var(--ks-text-secondary)] tabular-nums">
          <span>
            {t("spotlights.avgTrust")}{" "}
            <strong className="font-extrabold text-[var(--ks-teal-strong)]">
              {stats.avgTrustScore}/100
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold text-[var(--ks-text-primary)]">
              {stats.totalConfirmedJobs}
            </strong>{" "}
            {t("spotlights.confirmedJobs")}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-extrabold text-[var(--ks-text-primary)]">
              {stats.kycVerifiedCount}/{spotlights.length}
            </strong>{" "}
            {t("spotlights.kycChecked")}
          </span>
        </div>
      </div>

      {/* Interactive Trade Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter spotlight workers by trade"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-1"
        >
          <button
            type="button"
            onClick={() => setSelectedTrade("all")}
            aria-pressed={selectedTrade === "all"}
            className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              selectedTrade === "all"
                ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                : "text-[var(--ks-text-secondary)] hover:text-[var(--ks-text-primary)]"
            }`}
          >
            {t("spotlights.allTop")}
          </button>
          {availableTrades.map((trade) => (
            <button
              key={trade}
              type="button"
              onClick={() => setSelectedTrade(trade)}
              aria-pressed={selectedTrade === trade}
              className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold capitalize transition-colors ${
                selectedTrade === trade
                  ? "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] shadow-sm"
                  : "text-[var(--ks-text-secondary)] hover:text-[var(--ks-text-primary)]"
              }`}
            >
              {t(`trades.${trade}`)}
            </button>
          ))}
        </div>

        <Link
          href={isAuthenticated ? "/workers" : "/auth?role=customer&next=/workers"}
          className="ks-touch-target inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-sm font-bold text-[var(--ks-teal-strong)] underline-offset-4 hover:underline"
        >
          {isAuthenticated ? t("spotlights.exploreAll") : t("spotlights.signInExplore")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Spotlight Cards Grid */}
      {visibleWorkers.length === 0 ? (
        <div className="rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-6 text-center text-sm text-[var(--ks-text-secondary)]">
          {t("spotlights.emptyTrade")}
        </div>
      ) : (
        <div
          data-testid="worker-spotlights-grid"
          className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {visibleWorkers.map((worker) => {
            const isExpanded = Boolean(expandedIds[worker.id]);
            const imgFailed = Boolean(failedImages[worker.id]);
            const locationLabel = worker.area
              ? `${worker.area}, ${worker.city}`
              : worker.city;
            const passportHref = isAuthenticated
              ? `/workers/${worker.workerCode}`
              : `/auth?role=customer&next=/workers/${worker.workerCode}`;

            return (
              <article
                key={worker.id}
                data-testid={`spotlight-card-${worker.workerCode}`}
                className="flex flex-col overflow-hidden rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] shadow-[var(--ks-shadow-sm)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                {/* Verified Work Preview Header */}
                <div className="relative aspect-[32/21] w-full overflow-hidden bg-[var(--ks-bg-subtle)]">
                  {worker.featuredWorkImage && !imgFailed ? (
                    <img
                      src={worker.featuredWorkImage}
                      alt={
                        worker.featuredWorkTitle
                          ? `${worker.displayName} — ${worker.featuredWorkTitle}`
                          : `${worker.displayName} verified ${worker.primaryTrade} site work`
                      }
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [worker.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#14212B] to-[#0D6E6E] p-4 text-white">
                      <TradeIcon trade={worker.primaryTrade} size={34} />
                      <span className="text-xs font-semibold opacity-90">
                        {worker.featuredWorkTitle || t(`trades.${worker.primaryTrade}`)}
                      </span>
                    </div>
                  )}

                  {/* Measured dark contrast scrim for legible media overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14212B]/90 via-[#14212B]/35 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5 text-white">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white/90">
                        {worker.featuredWorkTitle || t(`trades.${worker.primaryTrade}`)}
                      </p>
                      <p className="font-mono text-[11px] text-white/75">
                        {worker.workerCode}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <span className="block text-lg font-extrabold leading-none text-[#FFD166]">
                        {worker.trustScore}
                        <span className="text-xs font-bold text-white/80">/100</span>
                      </span>
                      <span className="text-[11px] font-semibold text-white/90">
                        {t("spotlights.trustScoreLabel")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-3.5">
                    {/* Identity & Clean Unboxed Metadata */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-lg font-extrabold text-[var(--ks-text-primary)]">
                          {worker.displayName}
                        </h3>
                        {worker.kycVerified && (
                          <span
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[var(--ks-teal-strong)]"
                            title={t("privacy.simKycBadge")}
                          >
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{t("spotlights.kycChecked")}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[var(--ks-text-secondary)] tabular-nums">
                        <span className="capitalize">{t(`trades.${worker.primaryTrade}`)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{locationLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {worker.yearsExperience} {t("spotlights.yrsExp")}
                        </span>
                      </div>
                    </div>

                    {/* Quantified Proof Strip (Hairline Divided, Tabular Numerals) */}
                    <dl className="grid grid-cols-3 gap-2 border-y border-[var(--ks-border)] py-3 text-left tabular-nums">
                      <div>
                        <dt className="text-[11px] font-medium text-[var(--ks-text-secondary)]">
                          {t("spotlights.jobsLabel")}
                        </dt>
                        <dd className="mt-0.5 text-sm font-extrabold text-[var(--ks-text-primary)]">
                          {worker.completedJobsCount}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-medium text-[var(--ks-text-secondary)]">
                          {t("spotlights.ratingLabel")}
                        </dt>
                        <dd className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[var(--ks-text-primary)]">
                          <Star
                            className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                            aria-hidden="true"
                          />
                          <span>{worker.avgRating.toFixed(1)}</span>
                          <span className="text-xs font-medium text-[var(--ks-text-secondary)]">
                            ({worker.totalReviews})
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-medium text-[var(--ks-text-secondary)]">
                          {t("spotlights.responseLabel")}
                        </dt>
                        <dd className="mt-0.5 text-sm font-extrabold text-[var(--ks-teal-strong)]">
                          {worker.responseRate}%
                        </dd>
                      </div>
                    </dl>

                    {/* Bio & Unboxed Skills Line */}
                    <p className="line-clamp-2 text-sm leading-relaxed text-[var(--ks-text-primary)]">
                      {worker.bio}
                    </p>
                    {worker.topSkills.length > 0 && (
                      <p className="text-xs font-medium text-[var(--ks-text-secondary)]">
                        {worker.topSkills.join(" · ")}
                      </p>
                    )}

                    {/* Expandable Open 6-Component Trust Breakdown */}
                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={() => toggleBreakdown(worker.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`trust-breakdown-${worker.id}`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[var(--ks-teal-strong)] hover:underline"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                            <span>{t("spotlights.hideTrust")}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            <span>{t("spotlights.inspectTrust")}</span>
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <div
                          id={`trust-breakdown-${worker.id}`}
                          className="mt-2.5 space-y-2 border-t border-[var(--ks-border)] pt-3"
                        >
                          {worker.trustComponents.map((comp) => {
                            const pct = Math.round((comp.score / comp.maxScore) * 100);
                            return (
                              <div key={comp.key} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                                  <span className="font-medium text-[var(--ks-text-secondary)]">
                                    {comp.label}
                                  </span>
                                  <span className="font-bold text-[var(--ks-text-primary)]">
                                    {comp.score}/{comp.maxScore}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ks-bg-subtle)]">
                                  <div
                                    className="h-full rounded-full bg-[var(--ks-teal)]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="flex items-center justify-between gap-3 border-t border-[var(--ks-border)] pt-3.5">
                    <div className="tabular-nums">
                      <span className="text-base font-extrabold text-[var(--ks-text-primary)]">
                        {formatInr(worker.dailyRateInr, locale)}
                      </span>
                      <span className="text-xs font-medium text-[var(--ks-text-secondary)]">
                        {t("spotlights.perDay")}
                      </span>
                    </div>

                    <Link
                      href={passportHref}
                      className="ks-touch-target inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[var(--ks-saffron)] px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[var(--ks-saffron-strong)]"
                    >
                      <span>
                        {isAuthenticated
                          ? t("spotlights.openPassport")
                          : t("spotlights.signInToView")}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer Controls: Show More / Privacy Assurance */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--ks-text-secondary)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--ks-teal)]" aria-hidden="true" />
          <span>{t("spotlights.privacyNote")}</span>
        </p>

        {selectedTrade === "all" && filtered.length > 3 && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="ks-touch-target inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-4 py-2 text-xs font-bold text-[var(--ks-text-primary)] transition-colors hover:bg-[var(--ks-bg-subtle)]"
          >
            {showAll
              ? t("spotlights.showLess")
              : t("spotlights.showMore", { count: filtered.length })}
          </button>
        )}
      </div>
    </section>
  );
}
