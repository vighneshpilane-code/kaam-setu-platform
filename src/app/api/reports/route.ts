import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";

const reportSchema = z.object({
  targetType: z.enum(["worker", "customer", "job"]),
  targetId: z.string().min(2),
  category: z.enum(["wage_dispute", "safety_concern", "fake_profile", "harassment", "other"]),
  details: z.string().trim().min(5).max(800),
});

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }
  try {
    const body = reportSchema.parse(await request.json());
    const session = await getActiveSession();
    const saved = demoStore.addSafetyReport({
      targetType: body.targetType,
      targetId: sanitizePlainText(body.targetId, 80),
      category: body.category,
      details: sanitizePlainText(body.details, 800),
    });
    await recordSecurityEvent({
      actorId: session?.userId ?? null,
      actorRole: session?.role ?? "anonymous",
      eventType: "safety.report_filed",
      targetType: body.targetType,
      targetId: body.targetId,
      ip: getClientIpFromRequest(request),
      userAgent: request.headers.get("user-agent"),
      outcome: "allowed",
      details: { category: body.category },
    });
    return NextResponse.json({ ok: true, report: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to file report" },
      { status: 400 }
    );
  }
}
