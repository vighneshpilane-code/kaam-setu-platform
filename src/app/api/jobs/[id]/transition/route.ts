import { NextResponse } from "next/server";
import { z } from "zod";
import { runDisputeSummaryAI } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import {
  syncApplicationToSupabase,
  syncJobToSupabase,
  syncWorkerToSupabase,
} from "@/lib/supabase/sync";
import { APPLICATION_STATUSES, type ApplicationStatus, LOCALES } from "@/lib/types";

const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  applied: ["shortlisted", "hired", "rejected"],
  shortlisted: ["hired", "rejected"],
  hired: ["in_progress", "completed", "rejected"],
  in_progress: ["completed"],
  completed: [],
  rejected: [],
};

const transitionSchema = z.object({
  applicationId: z.string().min(4),
  nextStatus: z.enum(APPLICATION_STATUSES),
  fairChecklistConfirmed: z.boolean().optional(),
  confirmCompleteBy: z.enum(["customer", "worker"]).optional(),
  locale: z.enum(LOCALES).default("en"),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("customer");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: jobId } = await context.params;
  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");

  try {
    const body = transitionSchema.parse(await request.json());
    const job = demoStore.getJobById(jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

    // Strict IDOR guard: only the owning customer can transition pipeline stages
    if (job.customerId !== auth.session.userId) {
      await recordSecurityEvent({
        actorId: auth.session.userId,
        actorRole: auth.session.role,
        eventType: "job.transition_idor_blocked",
        targetType: "job",
        targetId: job.id,
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json(
        { error: "Forbidden: only the customer who posted this job can update hiring stages." },
        { status: 403 }
      );
    }

    const existingApp = demoStore
      .getApplicationsForJob(jobId)
      .find((a) => a.id === body.applicationId);
    if (!existingApp) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    // Strict State-Machine Enforcement
    if (
      existingApp.status !== body.nextStatus &&
      !ALLOWED_TRANSITIONS[existingApp.status].includes(body.nextStatus)
    ) {
      return NextResponse.json(
        { error: `Invalid pipeline transition from ${existingApp.status} to ${body.nextStatus}.` },
        { status: 400 }
      );
    }

    if (body.nextStatus === "hired" && !body.fairChecklistConfirmed) {
      return NextResponse.json(
        { error: "Please confirm the Fair-Employment Safety & Wage Checklist before hiring." },
        { status: 400 }
      );
    }

    let disputeSummary = null;
    if (body.nextStatus === "hired") {
      disputeSummary = await runDisputeSummaryAI({
        jobTitle: job.title,
        jobDescription: job.description,
        rateInr: Math.round(job.budgetMaxInr / Math.max(1, job.durationDays)),
        durationDays: job.durationDays,
        locale: body.locale,
      });
    }

    const updated = demoStore.transitionApplication({
      applicationId: body.applicationId,
      nextStatus: body.nextStatus,
      fairChecklistConfirmed: body.fairChecklistConfirmed,
      disputeSummary,
      confirmCompleteBy: body.confirmCompleteBy,
    });

    if (!updated) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const worker = demoStore.getWorkerByIdOrCode(updated.workerId);
    const updatedJob = demoStore.getJobById(jobId);
    await syncApplicationToSupabase(updated);
    if (updatedJob) await syncJobToSupabase(updatedJob);
    if (worker) await syncWorkerToSupabase(worker);

    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: `job.pipeline_${body.nextStatus}`,
      targetType: "job_application",
      targetId: updated.id,
      ip,
      userAgent: ua,
      outcome: "allowed",
      details: { workerCode: worker?.workerCode },
    });

    const eventMap: Record<string, "application.shortlisted" | "job.hired" | undefined> = {
      shortlisted: "application.shortlisted",
      hired: "job.hired",
    };
    const eventType = eventMap[body.nextStatus];
    if (eventType && worker) {
      await dispatchLifecycleNotification({
        event: eventType,
        locale: auth.session.locale,
        jobTitle: job.title,
        area: `${job.area}, ${job.city}`,
        recipientPhone: worker.phoneE164,
        title: body.nextStatus === "hired" ? `Hired: ${job.title}` : `Shortlisted: ${job.title}`,
        body: `Updated pipeline status: ${body.nextStatus}`,
        url: `/jobs/${job.id}`,
      });
    }

    return NextResponse.json({
      ok: true,
      application: updated,
      workerTrustScore: worker?.trustScore,
      unlockedPhone:
        body.nextStatus === "hired" || body.nextStatus === "completed"
          ? worker?.phoneE164
          : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Pipeline update failed" },
      { status: 400 }
    );
  }
}
