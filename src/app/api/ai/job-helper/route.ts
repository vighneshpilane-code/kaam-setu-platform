import { NextResponse } from "next/server";
import { z } from "zod";
import { runJobHelperAI } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { getClientIpFromRequest } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { LOCALES } from "@/lib/types";

const helperSchema = z.object({
  roughNeed: z.string().trim().min(4).max(800),
  city: z.string().trim().max(60).optional(),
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
  const rl = checkRateLimit(`jobhelper:${auth.session.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = helperSchema.parse(await request.json());
    const data = await runJobHelperAI(body);
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Job helper failed" },
      { status: 400 }
    );
  }
}
