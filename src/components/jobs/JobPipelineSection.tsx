"use client";

import React from "react";
import { CheckCircle2, FileCheck2, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatInr } from "@/lib/format";
import type { ApplicationStatus, JobApplication, LocaleCode } from "@/lib/types";

export function JobPipelineSection({
  applications,
  fallbackBudgetMaxInr,
  locale,
  onTransition,
  onSelectHire,
  onSelectReview,
}: {
  applications: JobApplication[];
  fallbackBudgetMaxInr: number;
  locale: LocaleCode;
  onTransition: (appId: string, nextStatus: ApplicationStatus, confirmChecklist?: boolean) => void;
  onSelectHire: (app: JobApplication) => void;
  onSelectReview: (app: JobApplication) => void;
}) {
  return (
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
                    <p className="mt-1 text-xs text-[var(--ks-text-secondary)]">{app.workerNote}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {app.status === "applied" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onTransition(app.id, "shortlisted")}
                    >
                      Shortlist
                    </Button>
                  )}
                  {(app.status === "applied" || app.status === "shortlisted") && (
                    <Button type="button" size="sm" onClick={() => onSelectHire(app)}>
                      Hire (Fair Checklist)
                    </Button>
                  )}
                  {app.status === "hired" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onTransition(app.id, "in_progress", true)}
                    >
                      Mark In Progress
                    </Button>
                  )}
                  {(app.status === "hired" || app.status === "in_progress") && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onTransition(app.id, "completed", true)}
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
                      onClick={() => onSelectReview(app)}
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
                        · {formatInr(app.escrowAmountInr ?? fallbackBudgetMaxInr, locale)}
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
  );
}
