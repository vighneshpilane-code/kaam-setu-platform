"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { Button, NativeDialog } from "@/components/ui/Primitives";
import type { JobApplication } from "@/lib/types";

export function FairChecklistHireDialog({
  hireTarget,
  checklist,
  setChecklist,
  onClose,
  onConfirmHire,
}: {
  hireTarget: JobApplication | null;
  checklist: { fairWageAgreed: boolean; safeWorkspace: boolean; timelyUpiPayment: boolean };
  setChecklist: React.Dispatch<
    React.SetStateAction<{
      fairWageAgreed: boolean;
      safeWorkspace: boolean;
      timelyUpiPayment: boolean;
    }>
  >;
  onClose: () => void;
  onConfirmHire: (applicationId: string) => void;
}) {
  return (
    <NativeDialog
      open={Boolean(hireTarget)}
      onClose={onClose}
      title="Fair-Employment Safety & Wage Checklist"
    >
      {hireTarget && (
        <div className="space-y-4 text-sm">
          <p className="font-semibold">
            Confirm these worker protections before hiring <strong>{hireTarget.workerName}</strong>.
            Completing hire generates a bilingual Dispute-Safe Summary and unlocks contact.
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
              onChange={(e) => setChecklist((c) => ({ ...c, timelyUpiPayment: e.target.checked }))}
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
            onClick={() => onConfirmHire(hireTarget.id)}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Confirm Hire & Generate Dispute-Safe Summary
          </Button>
        </div>
      )}
    </NativeDialog>
  );
}

export function VerifiedReviewDialog({
  reviewTarget,
  rating,
  setRating,
  comment,
  setComment,
  onClose,
  onSubmit,
}: {
  reviewTarget: JobApplication | null;
  rating: number;
  setRating: (value: number) => void;
  comment: string;
  setComment: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <NativeDialog
      open={Boolean(reviewTarget)}
      onClose={onClose}
      title="Submit Confirmed-Job Verified Review"
    >
      <form onSubmit={onSubmit} className="space-y-4 text-sm">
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
  );
}
