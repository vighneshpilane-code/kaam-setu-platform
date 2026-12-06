"use client";

import React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, Briefcase, QrCode, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge, Card } from "@/components/ui/Primitives";
import { QrScanner } from "@/components/workers/QrScanner";
import { formatDateLocalized, formatInr } from "@/lib/format";
import type { JobPosting, LocaleCode, NotificationItem } from "@/lib/types";

export function CustomerDashboardClient({
  customerName,
  jobs,
  notifications,
}: {
  customerName: string;
  jobs: JobPosting[];
  notifications: NotificationItem[];
}) {
  const t = useTranslations("customerDash");
  const locale = useLocale() as LocaleCode;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="teal">{t("hubBadge")}</Badge>
          <h1 className="mt-1 text-2xl font-extrabold">{customerName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/workers"
            className="ks-touch-target inline-flex items-center gap-2 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-4 text-sm font-bold"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            {t("discoverBtn")}
          </Link>
          <Link
            href="/jobs"
            className="ks-touch-target inline-flex items-center gap-2 rounded-xl bg-[var(--ks-saffron)] px-4 text-sm font-bold text-white"
          >
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            {t("postJobBtn")}
          </Link>
        </div>
      </div>

      <QrScanner />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <QrCode className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
            {t("activeJobsTitle", { count: jobs.length })}
          </h2>
          <div className="mt-3 space-y-3">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ks-border)] p-3"
              >
                <div className="min-w-0 flex-1">
                  <Badge tone={job.status === "completed" ? "success" : "teal"}>{job.status}</Badge>
                  <h3 className="mt-1 text-sm font-extrabold">{job.title}</h3>
                  <p className="text-xs text-[var(--ks-text-secondary)]">
                    {job.area}, {job.city} · {formatInr(job.budgetMinInr, locale)}–
                    {formatInr(job.budgetMaxInr, locale)}
                  </p>
                </div>
                <Link
                  href={`/jobs/${job.id}`}
                  className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-teal)] px-3.5 text-xs font-bold text-white"
                >
                  {t("manageBtn")}
                </Link>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Bell className="h-5 w-5 text-[var(--ks-teal)]" aria-hidden="true" />
            {t("alertsTitle")}
          </h2>
          <div className="mt-3 space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 text-xs"
              >
                <div className="flex flex-wrap justify-between gap-1 font-extrabold">
                  <span>{n.title}</span>
                  <time dateTime={n.createdAt}>{formatDateLocalized(n.createdAt, locale)}</time>
                </div>
                <p className="mt-1 text-[var(--ks-text-secondary)]">{n.body}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
