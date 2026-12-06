"use client";

import React from "react";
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
  return (
    <NativeDialog open={open} onClose={onClose} title={`Compare Workers (${workers.length}/3)`}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            Side-by-side comparison of selected verified worker passports
          </caption>
          <thead>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="col" className="p-2">
                Metric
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
                Trust Score
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2 font-extrabold text-[var(--ks-teal)]">
                  {w.trustScore}/100
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                Daily Rate
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {formatInr(w.dailyRateInr, locale)}/day
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                Experience
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {w.yearsExperience} yrs
                </td>
              ))}
            </tr>
            <tr className="border-b border-[var(--ks-border)]">
              <th scope="row" className="p-2 text-left font-semibold">
                Confirmed Jobs
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {w.completedJobsCount}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-2 text-left font-semibold">
                Identity
              </th>
              {workers.map((w) => (
                <td key={w.id} className="p-2">
                  {w.kycVerified ? "eKYC Verified (Sim)" : "Phone Verified"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </NativeDialog>
  );
}
