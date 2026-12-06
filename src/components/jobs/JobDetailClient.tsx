"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { LockOpen, Sparkles } from "lucide-react";
import { FairChecklistHireDialog, VerifiedReviewDialog } from "@/components/jobs/JobModals";
import { JobPipelineSection } from "@/components/jobs/JobPipelineSection";
import { type MatchCandidate, useJobPipeline } from "@/components/jobs/useJobPipeline";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatInr } from "@/lib/format";
import type { JobApplication, JobPosting } from "@/lib/types";

export function JobDetailClient({
  job,
  initialApplications,
  initialMatches,
}: {
  job: JobPosting;
  initialApplications: JobApplication[];
  initialMatches: MatchCandidate[];
}) {
  const t = useTranslations("jobs");
  const tTrades = useTranslations("trades");
  const pipe = useJobPipeline({ job, initialApplications });

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Badge tone="saffron" className="capitalize">
              {tTrades(job.trade)}
            </Badge>
            <Badge tone="teal">
              {job.area}, {job.city}
            </Badge>
            <Badge tone="neutral">{t("durationDays", { days: job.durationDays })}</Badge>
          </div>
          <strong className="text-lg font-extrabold text-[var(--ks-teal-strong)]">
            {formatInr(job.budgetMinInr, pipe.locale)} – {formatInr(job.budgetMaxInr, pipe.locale)}
          </strong>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold">{job.title}</h1>
        <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">{job.description}</p>
        <p className="mt-2 text-xs font-semibold text-[var(--ks-teal)]">{job.fairWageHint}</p>
      </Card>

      {pipe.feedbackMsg && (
        <output className="block rounded-xl border border-[var(--ks-teal)] bg-[var(--ks-teal-soft)] p-3 text-sm font-bold">
          {pipe.feedbackMsg}
        </output>
      )}

      {pipe.unlockedPhone && (
        <Card className="border-2 border-emerald-400 bg-emerald-50 text-emerald-950">
          <p className="flex items-center gap-2 text-sm font-extrabold">
            <LockOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("unlockedPhoneBanner", { phone: pipe.unlockedPhone })}</span>
          </p>
        </Card>
      )}

      <JobPipelineSection
        applications={pipe.applications}
        fallbackBudgetMaxInr={job.budgetMaxInr}
        locale={pipe.locale}
        onTransition={(id, next, confirmChecklist) =>
          void pipe.transitionApp(id, next, confirmChecklist)
        }
        onSelectHire={pipe.setHireTarget}
        onSelectReview={pipe.setReviewTarget}
      />

      <section aria-labelledby="job-matches-heading" className="space-y-3">
        <h2 id="job-matches-heading" className="flex items-center gap-2 text-xl font-extrabold">
          <Sparkles className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
          {t("topJobMatchesHeading")}
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {initialMatches.map((m, i) => (
            <Card key={m.worker.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <Badge tone="saffron">
                  {t("matchPercent", { rank: i + 1, score: m.totalScore })}
                </Badge>
                <h3 className="mt-1 text-base font-extrabold">{m.worker.displayName}</h3>
                <p className="text-xs font-semibold text-[var(--ks-teal)]">{m.whyMatch}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void pipe.inviteMatchedWorker(m.worker.id, m.whyMatch)}
              >
                {t("addToPipeline")}
              </Button>
            </Card>
          ))}
        </div>
      </section>

      <FairChecklistHireDialog
        hireTarget={pipe.hireTarget}
        checklist={pipe.checklist}
        setChecklist={pipe.setChecklist}
        onClose={() => pipe.setHireTarget(null)}
        onConfirmHire={(id) => {
          pipe.setHireTarget(null);
          void pipe.transitionApp(id, "hired", true);
        }}
      />

      <VerifiedReviewDialog
        reviewTarget={pipe.reviewTarget}
        rating={pipe.rating}
        setRating={pipe.setRating}
        comment={pipe.comment}
        setComment={pipe.setComment}
        onClose={() => pipe.setReviewTarget(null)}
        onSubmit={(e) => {
          e.preventDefault();
          void pipe.submitReview();
        }}
      />
    </div>
  );
}
