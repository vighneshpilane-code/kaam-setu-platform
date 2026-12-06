import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { syncWorkerToSupabase } from "@/lib/supabase/sync";

const ekycSchema = z.object({
  workerId: z.string().min(4),
  last4Digits: z.string().regex(/^\d{4}$/, "Enter last 4 simulated digits"),
});

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("worker");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");

  try {
    const body = ekycSchema.parse(await request.json());
    const target = demoStore.getWorkerByIdOrCode(body.workerId);
    if (!target) {
      return NextResponse.json({ error: "Worker not found" }, { status: 404 });
    }

    // Strict Zero-IDOR ownership guard
    if (target.profileId !== auth.session.userId) {
      await recordSecurityEvent({
        actorId: auth.session.userId,
        actorRole: auth.session.role,
        eventType: "worker.ekyc_idor_blocked",
        targetType: "worker",
        targetId: target.id,
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json(
        { error: "Forbidden: you can only verify eKYC on your own passport." },
        { status: 403 }
      );
    }

    const worker = demoStore.verifySimulatedEkyc(target.id, body.last4Digits);
    if (worker) {
      await syncWorkerToSupabase(worker);
    }
    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: "worker.ekyc_verified",
      targetType: "worker",
      targetId: target.workerCode,
      ip,
      userAgent: ua,
      outcome: "allowed",
    });

    return NextResponse.json({
      ok: true,
      simulatedNotice: "Simulated DigiLocker/Aadhaar eKYC completed for demo verification.",
      worker,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "eKYC validation failed" },
      { status: 400 }
    );
  }
}
