import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth/session";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { demoStore } from "@/lib/demo/store";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";
import { reviewCreateSchema } from "@/lib/types";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = reviewCreateSchema.parse(await request.json());
    const session = await getActiveSession();
    const customerId =
      session?.role === "customer" ? session.userId : SEED_CUSTOMERS[0]!.id;

    const result = demoStore.addVerifiedReview({
      jobId: body.jobId,
      applicationId: body.applicationId,
      workerId: body.workerId,
      customerId,
      rating: body.rating,
      comment: sanitizePlainText(body.comment, 600),
      tags: body.tags.map((t) => sanitizePlainText(t, 32)),
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await dispatchLifecycleNotification({
      event: "review.received",
      locale: session?.locale ?? "hi",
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
