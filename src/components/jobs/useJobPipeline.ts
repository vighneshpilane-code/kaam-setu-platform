"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { ApplicationStatus, JobApplication, JobPosting, LocaleCode } from "@/lib/types";

export interface MatchCandidate {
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

export function useJobPipeline({
  job,
  initialApplications,
}: {
  job: JobPosting;
  initialApplications: JobApplication[];
}) {
  const t = useTranslations("jobs");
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
      setFeedbackMsg(json.error || t("postFailed"));
      return;
    }
    setApplications((prev) =>
      prev.map((a) => (a.id === json.application!.id ? json.application! : a))
    );
    if (json.unlockedPhone) setUnlockedPhone(json.unlockedPhone);
    setFeedbackMsg(
      `${t("pipelineUpdated", { status: nextStatus })}${
        json.workerTrustScore ? ` · ${t("trustBadge", { score: json.workerTrustScore })}` : ""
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
      setFeedbackMsg(json.error || t("inviteNeedCustomer"));
      return;
    }
    if (json.application) {
      setApplications((prev) =>
        prev.some((a) => a.id === json.application!.id) ? prev : [json.application!, ...prev]
      );
      setFeedbackMsg(t("inviteAdded"));
    }
  };

  const submitReview = async () => {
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
      setFeedbackMsg(json.error || t("reviewFailed"));
      return;
    }
    setReviewTarget(null);
    setFeedbackMsg(t("reviewSuccess", { rating, score: json.workerTrustScore ?? 0 }));
    setApplications((prev) =>
      prev.map((a) =>
        a.workerId === reviewTarget.workerId && json.workerTrustScore
          ? { ...a, workerTrustScore: json.workerTrustScore }
          : a
      )
    );
  };

  return {
    locale,
    applications,
    hireTarget,
    setHireTarget,
    checklist,
    setChecklist,
    reviewTarget,
    setReviewTarget,
    rating,
    setRating,
    comment,
    setComment,
    feedbackMsg,
    unlockedPhone,
    transitionApp,
    inviteMatchedWorker,
    submitReview,
  };
}
