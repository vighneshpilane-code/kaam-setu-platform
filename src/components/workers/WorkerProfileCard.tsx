"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ShieldCheck, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TradeIcon } from "@/components/icons/TradeIcons";
import { Badge } from "@/components/ui/Primitives";
import { formatInr } from "@/lib/format";
import { orderWorkerSkillsForDisplay } from "@/lib/workers/skills-filter";
import type { LocaleCode, WorkerProfile } from "@/lib/types";

export function WorkerProfileCard({
  worker,
  distanceKm,
  locale,
  selectedSkills,
  isCompared,
  onToggleCompare,
}: {
  worker: WorkerProfile;
  distanceKm: number | null;
  locale: LocaleCode;
  selectedSkills: string[];
  isCompared: boolean;
  onToggleCompare: (code: string) => void;
}) {
  const t = useTranslations("discovery");
  const tPass = useTranslations("passport");
  const tTrades = useTranslations("trades");
  const displaySkills = orderWorkerSkillsForDisplay(worker.skills, selectedSkills, 3);
  const availLabel =
    worker.availability === "available"
      ? t("availableNow")
      : worker.availability === "busy"
        ? t("busy")
        : t("offline");

  return (
    <article className="ks-card-container">
      <div className="ks-card-inner">
        <div className="ks-card-header">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--ks-saffron-soft)] text-[var(--ks-saffron-strong)]">
              <TradeIcon trade={worker.primaryTrade} size={24} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-extrabold">{worker.displayName}</h3>
              <p className="text-xs font-semibold capitalize text-[var(--ks-text-secondary)]">
                {tTrades(worker.primaryTrade)} · {worker.area}, {worker.city}
                {distanceKm !== null ? ` (${distanceKm.toFixed(1)} km)` : ""}
              </p>
            </div>
          </div>
          <Badge tone={worker.trustScore >= 80 ? "teal" : "saffron"}>{worker.trustScore}/100</Badge>
        </div>

        <div className="ks-card-metrics grid grid-cols-3 gap-2 rounded-xl bg-[var(--ks-bg-subtle)] p-2.5 text-center text-xs">
          <div>
            <span className="block text-[10px] text-[var(--ks-text-secondary)]">
              {t("rateLabel")}
            </span>
            <strong>{formatInr(worker.dailyRateInr, locale)}</strong>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--ks-text-secondary)]">
              {t("jobsLabel")}
            </span>
            <strong>{worker.completedJobsCount}</strong>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--ks-text-secondary)]">
              {t("ratingLabel")}
            </span>
            <strong className="inline-flex items-center gap-0.5">
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-hidden="true" />
              {worker.avgRating.toFixed(1)}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          {worker.kycVerified && (
            <Badge tone="success">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {tPass("ekycShort")}
            </Badge>
          )}
          <Badge tone="neutral">{availLabel}</Badge>
          {displaySkills.map(({ skill, matched }) => (
            <Badge key={skill} tone={matched ? "teal" : "neutral"}>
              {skill}
            </Badge>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="ks-touch-target flex cursor-pointer items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              data-compare-toggle="true"
              checked={isCompared}
              onChange={() => onToggleCompare(worker.workerCode)}
              className="h-5 w-5"
            />
            {t("compareLabel")}
          </label>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/verify/${worker.workerCode}`}
              className="ks-touch-target inline-flex items-center rounded-xl border border-[var(--ks-border)] px-3 text-xs font-bold"
            >
              {t("qrLiteBtn")}
            </Link>
            <Link
              href={`/workers/${worker.workerCode}`}
              className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-saffron)] px-3.5 text-xs font-bold text-white"
            >
              {t("passportBtn")}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
