"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { NativeDialog } from "@/components/ui/Primitives";
import { formatInr } from "@/lib/format";
import type { LocaleCode, WorkerProfile } from "@/lib/types";

export function WorkerCompareDialog({
  open,
  onClose,
  workers,
  locale,
}: {
  open: boolean;
  onClose: () => void;
  workers: WorkerProfile[];
  locale: LocaleCode;
}) {
  const t = useTranslations("discovery");
  const tPass = useTranslations("passport");
  const tSpot = useTranslations("spotlights");

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={t("compareDialogTitle", { count: workers.length })}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{t("compareCaption")}</caption>
          <thead>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="col" className="p-2">
                {t("metricCol")}
              </th>
              {workers.map((w) => (
                <th key={w.id} scope="col" className="p-2 font-extrabold">
                  {w.displayName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                {t("trustScoreRow")}
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2 font-extrabold text-[var(--ks-teal)]">
                  {w.trustScore}/100
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                {t("dailyRateRow")}
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {formatInr(w.dailyRateInr, locale)}
                  {tSpot("perDay")}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                {t("experienceRow")}
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {t("yrsUnit", { yrs: w.yearsExperience })}
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                {t("confirmedJobsRow")}
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {w.completedJobsCount}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-2 text-left font-semibold">
                {t("identityRow")}
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {w.kycVerified ? tPass("ekycVerified") : tPass("phoneVerified")}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </NativeDialog>
  );
}
