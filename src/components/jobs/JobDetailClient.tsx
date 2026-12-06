"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle2, FileCheck2, LockOpen, ShieldCheck, Sparkles, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge, Button, Card, NativeDialog } from "@/components/ui/Primitives";
import { formatInr } from "@/lib/format";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { ApplicationStatus, JobApplication, JobPosting, LocaleCode } from "@/lib/types";

interface MatchCandidate {
  worker: {
    id: string;
    workerCode: string;
    displayName: string;
    primaryTrade: string;
    trustScore: number;
    dailyRateInr: number;
    area: string;
  };
  totalScore: number;
  whyMatch: string;
}

export function JobDetailClient({
  job,
  initialApplications,
  initialMatches,
}: {
  job: JobPosting;
  initialApplications: JobApplication[];
  initialMatches: MatchCandidate[];
}) {
  const locale = useLocale() as LocaleCode;
  const [applications, setApplications] = useState<JobApplication[]>(initialApplications);
  const [hireTarget, setHireTarget] = useState<JobApplication | null>(null);
  const [checklist, setChecklist] = useState({
    fairWageAgreed: true,
    safeWorkspace: true,
    timelyUpiPayment: true,
  });
  const [reviewTarget, setReviewTarget] = useState<JobApplication | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState(
    "Clean, timely work completed exactly as agreed in the summary."
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [unlockedPhone, setUnlockedPhone] = useState<string | null>(null);

  // Realtime subscription via Supabase Realtime (with clean polling fallback in Demo Mode)
  useEffect(() => {
    let active = true;
    let cleanupRealtime: (() => void) | null = null;

    void (async () => {
      const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
      const supabase = createSupabaseBrowserClient();
      if (!active || !supabase) return;

      const channel = supabase
        .channel(`job-${job.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "job_applications",
            filter: `job_id=eq.${job.id}`,
          },
          async () => {
            const res = await fetch(`/api/jobs?jobId=${job.id}`);
            const json = (await res.json()) as { applications?: JobApplication[] };
            if (json.applications) setApplications(json.applications);
          }
        )
        .subscribe();

      cleanupRealtime = () => {
        void supabase.removeChannel(channel);
      };
    })();

    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/jobs?jobId=${job.id}`);
        const json = (await res.json()) as { applications?: JobApplication[] };
        if (json.applications) setApplications(json.applications);
      } catch {
        // ignore offline polling error
      }
    }, 8000);

    return () => {
      active = false;
      cleanupRealtime?.();
      window.clearInterval(timer);
    };
  }, [job.id]);

  const transitionApp = async (
    appId: string,
    nextStatus: ApplicationStatus,
    confirmChecklist = false
  ) => {
    const res = await secureFetch(`/api/jobs/${job.id}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId: appId,
        nextStatus,
        fairChecklistConfirmed: confirmChecklist,
        confirmCompleteBy: nextStatus === "completed" ? "customer" : undefined,
        locale,
      }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      application?: JobApplication;
      workerTrustScore?: number;
      unlockedPhone?: string;
      error?: string;
    };
    if (!res.ok || !json.application) {
      setFeedbackMsg(json.error || "Could not update pipeline");
      return;
    }
    setApplications((prev) =>
      prev.map((a) => (a.id === json.application!.id ? json.application! : a))
    );
    if (json.unlockedPhone) setUnlockedPhone(json.unlockedPhone);
    setFeedbackMsg(
      `Pipeline updated to "${nextStatus}"${
        json.workerTrustScore ? ` · Worker Trust Score: ${json.workerTrustScore}/100` : ""
      }`
    );
  };

  const inviteMatchedWorker = async (workerId: string, matchReason: string) => {
    const res = await secureFetch("/api/jobs/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: job.id,
        workerId,
        workerNote: `Matched via KAAM-SETU AI (${matchReason})`,
      }),
    });
    const json = (await res.json()) as { application?: JobApplication; error?: string };
    if (!res.ok) {
      setFeedbackMsg(json.error || "Sign in as the hiring customer to invite workers.");
      return;
    }
    if (json.application) {
      setApplications((prev) =>
        prev.some((a) => a.id === json.application!.id) ? prev : [json.application!, ...prev]
      );
      setFeedbackMsg("Worker added to job pipeline as Applied.");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    const res = await secureFetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: job.id,
        applicationId: reviewTarget.id,
        workerId: reviewTarget.workerId,
        rating,
        comment,
        tags: ["punctual", "clean_work", "fair_price"],
      }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      workerTrustScore?: number;
      error?: string;
    };
    if (!res.ok) {
      setFeedbackMsg(json.error || "Review failed");
      return;
    }
    setReviewTarget(null);
    setFeedbackMsg(
      `Verified ${rating}★ review recorded! Worker Trust Score rose to ${json.workerTrustScore}/100.`
    );
    setApplications((prev) =>
      prev.map((a) =>
        a.workerId === reviewTarget.workerId && json.workerTrustScore
          ? { ...a, workerTrustScore: json.workerTrustScore }
          : a
      )
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Badge tone="saffron" className="capitalize">
              {job.trade}
            </Badge>
            <Badge tone="teal">
              {job.area}, {job.city}
            </Badge>
            <Badge tone="neutral">{job.durationDays} day(s)</Badge>
          </div>
          <strong className="text-lg font-extrabold text-[var(--ks-teal-strong)]">
            {formatInr(job.budgetMinInr, locale)} – {formatInr(job.budgetMaxInr, locale)}
          </strong>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold">{job.title}</h1>
        <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">{job.description}</p>
        <p className="mt-2 text-xs font-semibold text-[var(--ks-teal)]">{job.fairWageHint}</p>
      </Card>

      {feedbackMsg && (
        <output className="block rounded-xl border border-[var(--ks-teal)] bg-[var(--ks-teal-soft)] p-3 text-sm font-bold">
          {feedbackMsg}
        </output>
      )}

      {unlockedPhone && (
        <Card className="border-2 border-emerald-400 bg-emerald-50 text-emerald-950">
          <p className="flex items-center gap-2 text-sm font-extrabold">
            <LockOpen className="h-4 w-4" aria-hidden="true" />
            Hire Confirmed — Worker Phone Unlocked: {unlockedPhone}
          </p>
        </Card>
      )}

      {/* Realtime Hiring Pipeline */}
      <section aria-labelledby="pipeline-heading" className="space-y-3">
        <h2 id="pipeline-heading" className="text-xl font-extrabold">
          Live Job Pipeline (Applied → Shortlisted → Hired → In Progress → Completed)
        </h2>

        {applications.length === 0 ? (
          <Card>
            <p className="text-sm text-[var(--ks-text-secondary)]">
              No workers in pipeline yet. Shortlist a top AI match below or wait for applicants.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {applications.map((app) => (
              <Card key={app.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/workers/${app.workerCode}`}
                        className="text-lg font-extrabold underline decoration-[var(--ks-saffron)]"
                      >
                        {app.workerName}
                      </Link>
                      <Badge tone="teal">Trust {app.workerTrustScore}/100</Badge>
                      <Badge tone="saffron" className="uppercase">
                        {app.status}
                      </Badge>
                    </div>
                    {app.workerNote && (
                      <p className="mt-1 text-xs text-[var(--ks-text-secondary)]">
                        {app.workerNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {app.status === "applied" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void transitionApp(app.id, "shortlisted")}
                      >
                        Shortlist
                      </Button>
                    )}
                    {(app.status === "applied" || app.status === "shortlisted") && (
                      <Button type="button" size="sm" onClick={() => setHireTarget(app)}>
                        Hire (Fair Checklist)
                      </Button>
                    )}
                    {app.status === "hired" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => void transitionApp(app.id, "in_progress", true)}
                      >
                        Mark In Progress
                      </Button>
                    )}
                    {(app.status === "hired" || app.status === "in_progress") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => void transitionApp(app.id, "completed", true)}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Confirm Completion
                      </Button>
                    )}
                    {app.status === "completed" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => setReviewTarget(app)}
                      >
                        <Star className="h-4 w-4" aria-hidden="true" />
                        Leave Verified Review
                      </Button>
                    )}
                  </div>
                </div>

                {app.disputeSummary && (
                  <div className="rounded-xl border border-[var(--ks-teal)]/30 bg-[var(--ks-teal-soft)]/50 p-3 text-xs">
                    <p className="flex items-center gap-1.5 font-extrabold text-[var(--ks-teal-strong)]">
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                      Dispute-Safe Summary ({app.disputeSummary.generatedBy})
                    </p>
                    <p className="mt-1 font-bold">{app.disputeSummary.plainTitle}</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {app.disputeSummary.scopeBullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                    <p className="mt-1">
                      <strong>Payment:</strong> {app.disputeSummary.paymentSchedule}
                    </p>
                    <p>
                      <strong>Safety:</strong> {app.disputeSummary.cancellationAndSafety}
                    </p>
                    {app.escrowStatus && app.escrowStatus !== "unfunded" && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50/80 px-2.5 py-1.5 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
                        <span className="font-extrabold">
                          UPI Milestone Escrow (Demo Simulation):{" "}
                          {app.escrowStatus === "released_demo"
                            ? "Released to Worker UPI"
                            : "Held Safely in Escrow"}{" "}
                          · {formatInr(app.escrowAmountInr ?? job.budgetMaxInr, locale)}
                        </span>
                        {app.escrowUpiRef && (
                          <span className="font-mono text-[11px]">{app.escrowUpiRef}</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* AI Top 5 Smart Matches */}
      <section aria-labelledby="job-matches-heading" className="space-y-3">
        <h2 id="job-matches-heading" className="flex items-center gap-2 text-xl font-extrabold">
          <Sparkles className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
          Top 5 AI Smart Matches for This Job
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {initialMatches.map((m, i) => (
            <Card key={m.worker.id} className="flex items-center justify-between gap-3">
              <div>
                <Badge tone="saffron">
                  #{i + 1} · {m.totalScore}% match
                </Badge>
                <h3 className="mt-1 text-base font-extrabold">{m.worker.displayName}</h3>
                <p className="text-xs font-semibold text-[var(--ks-teal)]">{m.whyMatch}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void inviteMatchedWorker(m.worker.id, m.whyMatch)}
              >
                Add to Pipeline
              </Button>
            </Card>
          ))}
        </div>
      </section>

      {/* Fair-Employment Checklist Modal before Hire */}
      <NativeDialog
        open={Boolean(hireTarget)}
        onClose={() => setHireTarget(null)}
        title="Fair-Employment Safety & Wage Checklist"
      >
        {hireTarget && (
          <div className="space-y-4 text-sm">
            <p className="font-semibold">
              Confirm these worker protections before hiring{" "}
              <strong>{hireTarget.workerName}</strong>. Completing hire generates a bilingual
              Dispute-Safe Summary and unlocks contact.
            </p>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={checklist.fairWageAgreed}
                onChange={(e) => setChecklist((c) => ({ ...c, fairWageAgreed: e.target.checked }))}
                className="h-5 w-5"
              />
              <span>Agreed daily/contract rate meets fair local market band</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={checklist.safeWorkspace}
                onChange={(e) => setChecklist((c) => ({ ...c, safeWorkspace: e.target.checked }))}
                className="h-5 w-5"
              />
              <span>Safe site access, drinking water, and basic safety conditions ensured</span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={checklist.timelyUpiPayment}
                onChange={(e) =>
                  setChecklist((c) => ({ ...c, timelyUpiPayment: e.target.checked }))
                }
                className="h-5 w-5"
              />
              <span>Direct UPI/cash payout upon daily or milestone completion</span>
            </label>
            <Button
              type="button"
              className="w-full"
              disabled={
                !checklist.fairWageAgreed || !checklist.safeWorkspace || !checklist.timelyUpiPayment
              }
              onClick={() => {
                const id = hireTarget.id;
                setHireTarget(null);
                void transitionApp(id, "hired", true);
              }}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Confirm Hire & Generate Dispute-Safe Summary
            </Button>
          </div>
        )}
      </NativeDialog>

      {/* Confirmed-Completion Review Modal */}
      <NativeDialog
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Submit Confirmed-Job Verified Review"
      >
        <form onSubmit={submitReview} className="space-y-4 text-sm">
          <p className="text-xs font-semibold text-[var(--ks-teal)]">
            Only confirmed completed jobs can submit reviews, raising the worker&apos;s Trust Score
            transparently.
          </p>
          <label className="block font-bold">
            Star Rating (1–5)
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="ks-touch-target mt-1 w-full rounded-xl border border-[var(--ks-border)] px-3"
            >
              <option value={5}>5 ★ — Excellent, Punctual & Clean</option>
              <option value={4}>4 ★ — Good Work</option>
              <option value={3}>3 ★ — Satisfactory</option>
              <option value={2}>2 ★ — Needs Improvement</option>
              <option value={1}>1 ★ — Unresolved Issue</option>
            </select>
          </label>
          <label className="block font-bold">
            Work Review
            <textarea
              required
              minLength={5}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--ks-border)] p-3"
            />
          </label>
          <Button type="submit" className="w-full">
            Publish Verified Review & Update Trust Score
          </Button>
        </form>
      </NativeDialog>
    </div>
  );
}
