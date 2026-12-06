import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo/store";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";

const reportSchema = z.object({
  targetType: z.enum(["worker", "customer", "job"]),
  targetId: z.string().min(2),
  category: z.enum(["wage_dispute", "safety_concern", "fake_profile", "harassment", "other"]),
  details: z.string().trim().min(5).max(800),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = reportSchema.parse(await request.json());
    const saved = demoStore.addSafetyReport({
      targetType: body.targetType,
      targetId: sanitizePlainText(body.targetId, 80),
      category: body.category,
      details: sanitizePlainText(body.details, 800),
    });
    return NextResponse.json({ ok: true, report: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to file report" },
      { status: 400 }
    );
  }
}
