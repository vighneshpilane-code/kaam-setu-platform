import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { enforceRouteRateLimit, requireAuthenticatedRoute } from "@/lib/security/route-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const reportSchema = z.object({
  targetType: z.enum(["worker", "customer", "job"]),
  targetId: z.string().min(2),
  category: z.enum(["wage_dispute", "safety_concern", "fake_profile", "harassment", "other"]),
  details: z.string().trim().min(5).max(800),
});

export async function POST(request: Request) {
  const guard = await requireAuthenticatedRoute(request, { requireCsrf: true });
  if (!guard.ok) return guard.response;

  const ip = getClientIpFromRequest(request);
  const limited = enforceRouteRateLimit(
    `report:${guard.session.userId}:${ip}`,
    15,
    60_000,
    "Too many reports submitted. Wait briefly."
  );
  if (limited) return limited;

  try {
    const body = reportSchema.parse(await request.json());
    const saved = demoStore.addSafetyReport({
      targetType: body.targetType,
      targetId: sanitizePlainText(body.targetId, 80),
      category: body.category,
      details: sanitizePlainText(body.details, 800),
    });
    await recordSecurityEvent({
      actorId: guard.session.userId,
      actorRole: guard.session.role,
      eventType: "safety.report_filed",
      targetType: body.targetType,
      targetId: body.targetId,
      ip,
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
