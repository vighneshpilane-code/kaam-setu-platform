import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { syncApplicationToSupabase } from "@/lib/supabase/sync";

const applySchema = z.object({
  jobId: z.string().min(4),
  workerId: z.string().optional(),
  workerNote: z.string().trim().max(400).optional(),
  proposedRateInr: z.coerce.number().int().min(200).max(20000).optional(),
});

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = applySchema.parse(await request.json());
    const job = demoStore.getJobById(body.jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

    let targetWorkerId = auth.session.workerId;
    if (auth.session.role === "customer") {
      // Customer inviting a matched worker to their own job
      if (job.customerId !== auth.session.userId) {
        return NextResponse.json({ error: "Forbidden: not your job posting." }, { status: 403 });
      }
      if (!body.workerId) {
        return NextResponse.json(
          { error: "workerId is required to invite a worker." },
          { status: 400 }
        );
      }
      targetWorkerId = body.workerId;
    } else if (!targetWorkerId) {
      return NextResponse.json(
        { error: "Please complete your Worker Passport onboarding before applying to jobs." },
        { status: 400 }
      );
    }

    const app = demoStore.applyToJob({
      jobId: body.jobId,
      workerId: targetWorkerId,
      workerNote: body.workerNote ? sanitizePlainText(body.workerNote, 400) : undefined,
      proposedRateInr: body.proposedRateInr,
    });

    if (!app) {
      return NextResponse.json({ error: "Job or worker not found" }, { status: 404 });
    }

    await syncApplicationToSupabase(app);

    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: "job.application_created",
      targetType: "job_application",
      targetId: app.id,
      ip: getClientIpFromRequest(request),
      userAgent: request.headers.get("user-agent"),
      outcome: "allowed",
    });

    return NextResponse.json({ ok: true, application: app });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Application failed" },
      { status: 400 }
    );
  }
}
