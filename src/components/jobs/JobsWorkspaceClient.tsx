"use client";

import React, { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, Briefcase, CheckCircle2, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatDateLocalized, formatInr } from "@/lib/format";
import { evaluateFairWage } from "@/lib/geo/wages";
import { enqueueOfflineAction } from "@/lib/web/idb-queue";
import { secureFetch } from "@/lib/web/secure-fetch";
import { TRADES, type JobPosting, type LocaleCode, type TradeType } from "@/lib/types";

export function JobsWorkspaceClient({
  initialJobs,
  activeWorkerId,
  sessionRole,
}: {
  initialJobs: JobPosting[];
  activeWorkerId?: string;
  sessionRole?: "worker" | "customer";
}) {
  const t = useTranslations("jobs");
  const locale = useLocale() as LocaleCode;
  const [jobs, setJobs] = useState<JobPosting[]>(initialJobs);

  const [roughNeed, setRoughNeed] = useState("");
  const [helping, setHelping] = useState(false);
  const [posting, setPosting] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [trade, setTrade] = useState<TradeType>("plumber");
  const [city, setCity] = useState("Pune");
  const [area, setArea] = useState("Hadapsar");
  const [durationDays, setDurationDays] = useState(2);
  const [preferredDate, setPreferredDate] = useState("2026-12-08");
  const [budgetMinInr, setBudgetMinInr] = useState(1800);
  const [budgetMaxInr, setBudgetMaxInr] = useState(2200);

  const liveFairWage = useMemo(
    () =>
      evaluateFairWage({
        city,
        trade,
        budgetMinInr,
        budgetMaxInr,
        durationDays,
      }),
    [city, trade, budgetMinInr, budgetMaxInr, durationDays]
  );

  const runJobHelper = async () => {
    if (!roughNeed.trim()) return;
    setHelping(true);
    try {
      const res = await secureFetch("/api/ai/job-helper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roughNeed, city, locale }),
      });
      const json = (await res.json()) as {
        job?: {
          title: string;
          description: string;
          trade: TradeType;
          city: string;
          area: string;
          durationDays: number;
          suggestedBudgetMinInr: number;
          suggestedBudgetMaxInr: number;
        };
      };
      if (json.job) {
        setTitle(json.job.title);
        setDescription(json.job.description);
        setTrade(json.job.trade);
        setCity(json.job.city);
        setArea(json.job.area);
        setDurationDays(json.job.durationDays);
        setBudgetMinInr(json.job.suggestedBudgetMinInr);
        setBudgetMaxInr(json.job.suggestedBudgetMaxInr);
      }
    } finally {
      setHelping(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosting(true);
    setBannerMsg(null);
    try {
      const res = await secureFetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          trade,
          requiredSkills: [trade],
          city,
          area,
          budgetMinInr,
          budgetMaxInr,
          durationDays,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; job?: JobPosting; error?: string };
      if (!res.ok || !json.job) throw new Error(json.error || "Failed to post job");
      setJobs((prev) => [json.job!, ...prev]);
      setTitle("");
      setDescription("");
      setRoughNeed("");
      setBannerMsg(`Job "${json.job.title}" posted! Open it to run AI Smart Match.`);
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : "Could not post job");
    } finally {
      setPosting(false);
    }
  };

  const applyToJob = async (jobId: string) => {
    setApplyingId(jobId);
    setBannerMsg(null);
    const payload = {
      jobId,
      workerId: activeWorkerId,
      workerNote: "Available to start immediately with verified KAAM-SETU tools & safety gear.",
    };

    try {
      if (!navigator.onLine) {
        await enqueueOfflineAction({
          kind: "job_application",
          endpoint: "/api/jobs/apply",
          payload,
        });
        setBannerMsg("Offline: Job application saved to IndexedDB sync queue.");
        return;
      }

      const res = await secureFetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(json.error || "Application failed");
      setBannerMsg("Applied successfully! Customer notified via Realtime & webhook.");
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : "Could not apply");
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-2 border-[var(--ks-saffron)]/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold">{t("title")}</h1>
            <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">
              AI Job-Post Helper + City-Wise Fair-Wage Guard + Realtime Pipeline
            </p>
          </div>
          {!sessionRole && (
            <Link
              href="/auth?role=customer&next=/jobs"
              className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-teal)] px-4 text-xs font-bold text-white"
            >
              Sign In to Post or Apply
            </Link>
          )}
        </div>

        <div className="mt-4 space-y-2 rounded-xl bg-[var(--ks-saffron-soft)]/45 p-3.5">
          <label htmlFor="rough-need" className="block text-sm font-bold">
            {t("postRough")}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="rough-need"
              type="text"
              value={roughNeed}
              onChange={(e) => setRoughNeed(e.target.value)}
              placeholder='e.g. "हडपसर में बाथरूम लीकेज ठीक करना है 2 दिन का काम"'
              className="ks-touch-target min-w-[220px] flex-1 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
            />
            <Button type="button" onClick={runJobHelper} disabled={helping}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {helping ? "Structuring..." : t("generateJob")}
            </Button>
          </div>
        </div>

        <form onSubmit={handleCreateJob} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job Title *"
            aria-label="Job Title"
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={trade}
              onChange={(e) => setTrade(e.target.value as TradeType)}
              aria-label="Trade"
              className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm capitalize"
            >
              {TRADES.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={180}
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              aria-label="Duration days"
              className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
            />
          </div>

          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (Pune, Mumbai, Nagpur, Delhi, Bengaluru, Lucknow)"
            aria-label="City"
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          />
          <input
            type="text"
            required
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Area / Locality *"
            aria-label="Area"
            className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={200}
              required
              value={budgetMinInr}
              onChange={(e) => setBudgetMinInr(Number(e.target.value))}
              aria-label="Minimum budget in INR"
              className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
            />
            <input
              type="number"
              min={200}
              required
              value={budgetMaxInr}
              onChange={(e) => setBudgetMaxInr(Number(e.target.value))}
              aria-label="Maximum budget in INR"
              className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              aria-label="Preferred start date"
              className="ks-touch-target rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-sm"
            />
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Clear scope of work *"
              aria-label="Job description"
              className="rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-2.5 text-sm"
            />
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold sm:col-span-2 ${
              liveFairWage.isUnderpaid
                ? "border-red-300 bg-red-50 text-red-900"
                : "border-emerald-300 bg-emerald-50 text-emerald-900"
            }`}
          >
            <span className="flex items-center gap-2">
              {liveFairWage.isUnderpaid ? (
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              {liveFairWage.message}
            </span>
            {liveFairWage.isUnderpaid && (
              <button
                type="button"
                onClick={() => {
                  setBudgetMinInr(liveFairWage.recommendedMinTotalInr);
                  setBudgetMaxInr(liveFairWage.recommendedFairTotalInr);
                }}
                className="rounded-lg bg-red-800 px-3 py-1.5 text-white"
              >
                Adjust to Fair ₹{liveFairWage.recommendedFairTotalInr}
              </button>
            )}
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={posting} className="w-full sm:w-auto">
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              {posting ? "Publishing..." : "Publish Fair-Wage Job"}
            </Button>
          </div>
        </form>
      </Card>

      {bannerMsg && (
        <output className="block rounded-xl border border-[var(--ks-teal)] bg-[var(--ks-teal-soft)] p-3 text-sm font-bold">
          {bannerMsg}
        </output>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {jobs.map((job) => (
          <Card key={job.id} className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="saffron" className="capitalize">
                    {job.trade}
                  </Badge>
                  <Badge tone={job.status === "completed" ? "success" : "teal"}>
                    {job.status}
                  </Badge>
                  {job.fairWageFlag && <Badge tone="danger">Below Fair Floor</Badge>}
                </div>
                <time
                  dateTime={job.createdAt}
                  className="text-xs text-[var(--ks-text-secondary)]"
                >
                  {formatDateLocalized(job.createdAt, locale)}
                </time>
              </div>
              <h2 className="mt-2 text-lg font-extrabold">{job.title}</h2>
              <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">{job.description}</p>
              <p className="mt-2 text-xs font-bold">
                {job.area}, {job.city} · {job.durationDays} day(s) ·{" "}
                {formatInr(job.budgetMinInr, locale)}–{formatInr(job.budgetMaxInr, locale)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ks-border)] pt-3">
              <Link
                href={`/jobs/${job.id}`}
                className="ks-touch-target inline-flex items-center rounded-xl border border-[var(--ks-border)] px-3.5 text-xs font-bold"
              >
                Pipeline & AI Matches
              </Link>
              {job.status === "open" && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void applyToJob(job.id)}
                  disabled={applyingId === job.id}
                >
                  {applyingId === job.id ? "Applying..." : t("apply")}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
