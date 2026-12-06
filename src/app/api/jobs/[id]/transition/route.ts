import { NextResponse } from "next/server";
import { z } from "zod";
import { runDisputeSummaryAI } from "@/lib/ai/services";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import { assertSameOrigin } from "@/lib/security/sanitize";
import { APPLICATION_STATUSES, LOCALES } from "@/lib/types";

const transitionSchema = z.object({
  applicationId: z.string().min(4),
  nextStatus: z.enum(APPLICATION_STATUSES),
  fairChecklistConfirmed: z.boolean().optional(),
  confirmCompleteBy: z.enum(["customer", "worker"]).optional(),
  locale: z.enum(LOCALES).default("en"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id: jobId } = await context.params;
  try {
    const body = transitionSchema.parse(await request.json());
    const session = await getActiveSession();
    const job = demoStore.getJobById(jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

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
    const eventMap: Record<string, "application.shortlisted" | "job.hired" | undefined> = {
      shortlisted: "application.shortlisted",
      hired: "job.hired",
    };
    const eventType = eventMap[body.nextStatus];
    if (eventType && worker) {
      await dispatchLifecycleNotification({
        event: eventType,
        locale: session?.locale ?? body.locale,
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
      unlockedPhone: body.nextStatus === "hired" || body.nextStatus === "completed" ? worker?.phoneE164 : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Pipeline update failed" },
      { status: 400 }
    );
  }
}
