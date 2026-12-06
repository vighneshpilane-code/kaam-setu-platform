import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { syncReviewToSupabase, syncWorkerToSupabase } from "@/lib/supabase/sync";
import { reviewCreateSchema } from "@/lib/types";

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("customer");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");

  try {
    const body = reviewCreateSchema.parse(await request.json());
    const job = demoStore.getJobById(body.jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    if (job.customerId !== auth.session.userId) {
      await recordSecurityEvent({
        actorId: auth.session.userId,
        actorRole: auth.session.role,
        eventType: "review.idor_blocked",
        targetType: "job",
        targetId: job.id,
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json(
        { error: "Forbidden: only the job's customer can submit a confirmed review." },
        { status: 403 }
      );
    }

    const result = demoStore.addVerifiedReview({
      jobId: body.jobId,
      applicationId: body.applicationId,
      workerId: body.workerId,
      customerId: auth.session.userId,
      rating: body.rating,
      comment: sanitizePlainText(body.comment, 600),
      tags: body.tags.map((t) => sanitizePlainText(t, 32)),
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await syncReviewToSupabase(result.review);
    await syncWorkerToSupabase(result.worker);

    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: "review.verified_created",
      targetType: "worker",
      targetId: result.worker.workerCode,
      ip,
      userAgent: ua,
      outcome: "allowed",
      details: { rating: body.rating, trustScore: result.worker.trustScore },
    });

    await dispatchLifecycleNotification({
      event: "review.received",
      locale: auth.session.locale,
      rating: body.rating,
      trustScore: result.worker.trustScore,
      recipientPhone: result.worker.phoneE164,
      title: `Verified ${body.rating}★ Review Added`,
      body: `Trust Score rose to ${result.worker.trustScore}/100!`,
      url: `/workers/${result.worker.workerCode}`,
    });

    return NextResponse.json({
      ok: true,
      review: result.review,
      workerTrustScore: result.worker.trustScore,
      trustBreakdown: result.worker.trustBreakdown,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Review submission failed" },
      { status: 400 }
    );
  }
}
