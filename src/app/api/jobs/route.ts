import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { syncJobToSupabase } from "@/lib/supabase/sync";
import { jobCreateSchema } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  const workerId = searchParams.get("workerId");

  if (jobId) {
    const job = demoStore.getJobById(jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    const allApps = demoStore.getApplicationsForJob(job.id);
    // Only owning customer or applying worker sees applications
    const visibleApps =
      auth.session.role === "customer" && job.customerId === auth.session.userId
        ? allApps
        : allApps.filter((a) => a.workerId === auth.session.workerId);
    return NextResponse.json({
      job,
      applications: visibleApps,
    });
  }

  return NextResponse.json({
    jobs: demoStore.getJobs(),
    applications:
      workerId && workerId === auth.session.workerId
        ? demoStore.getApplicationsForWorker(workerId)
        : undefined,
  });
}

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("customer");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = jobCreateSchema.parse(await request.json());
    const maxBudget = Math.max(body.budgetMinInr, body.budgetMaxInr);
    const job = demoStore.createJob({
      customerId: auth.session.userId,
      customerName: auth.session.displayName,
      title: sanitizePlainText(body.title, 120),
      description: sanitizePlainText(body.description, 1200),
      trade: body.trade,
      requiredSkills: body.requiredSkills.map((s) => sanitizePlainText(s, 50)),
      city: sanitizePlainText(body.city, 60),
      area: sanitizePlainText(body.area, 80),
      budgetMinInr: body.budgetMinInr,
      budgetMaxInr: maxBudget,
      durationDays: body.durationDays,
    });

    await syncJobToSupabase(job);

    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: "job.created",
      targetType: "job",
      targetId: job.id,
      ip: getClientIpFromRequest(request),
      userAgent: request.headers.get("user-agent"),
      outcome: "allowed",
    });

    await dispatchLifecycleNotification({
      event: "job.posted",
      locale: auth.session.locale,
      jobTitle: job.title,
      area: `${job.area}, ${job.city}`,
      budgetMin: job.budgetMinInr,
      budgetMax: job.budgetMaxInr,
      title: `New ${job.trade} job in ${job.area}`,
      body: job.title,
      url: `/jobs/${job.id}`,
    });

    return NextResponse.json({ ok: true, job });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Job creation failed" },
      { status: 400 }
    );
  }
}
