import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth/session";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { demoStore } from "@/lib/demo/store";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";
import { jobCreateSchema } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  const workerId = searchParams.get("workerId");

  if (jobId) {
    const job = demoStore.getJobById(jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    return NextResponse.json({
      job,
      applications: demoStore.getApplicationsForJob(job.id),
    });
  }

  return NextResponse.json({
    jobs: demoStore.getJobs(),
    applications: workerId ? demoStore.getApplicationsForWorker(workerId) : undefined,
  });
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  try {
    const body = jobCreateSchema.parse(await request.json());
    const session = await getActiveSession();
    const customer =
      session?.role === "customer"
        ? { id: session.userId, name: session.displayName }
        : SEED_CUSTOMERS[0]!;

    const maxBudget = Math.max(body.budgetMinInr, body.budgetMaxInr);
    const job = demoStore.createJob({
      customerId: customer.id,
      customerName: customer.name,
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

    await dispatchLifecycleNotification({
      event: "job.posted",
      locale: session?.locale ?? "hi",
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
