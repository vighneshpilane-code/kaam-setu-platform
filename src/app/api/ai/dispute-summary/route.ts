import { NextResponse } from "next/server";
import { z } from "zod";
import { runDisputeSummaryAI } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { getClientIpFromRequest } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { LOCALES } from "@/lib/types";

const disputeSchema = z.object({
  jobTitle: z.string().min(3),
  jobDescription: z.string().min(5),
  rateInr: z.coerce.number().int().min(200),
  durationDays: z.coerce.number().int().min(1).default(1),
  locale: z.enum(LOCALES).default("en"),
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

  const ip = getClientIpFromRequest(request);
  const rl = checkRateLimit(`dispute:${auth.session.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  try {
    const body = disputeSchema.parse(await request.json());
    const summary = await runDisputeSummaryAI(body);
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Summary generation failed" },
      { status: 400 }
    );
  }
}
