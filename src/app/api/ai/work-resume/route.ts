import { NextResponse } from "next/server";
import { z } from "zod";
import { runWorkResumeAI } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { LOCALES } from "@/lib/types";

const resumeSchema = z.object({
  workerId: z.string().min(3),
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
  const rl = checkRateLimit(`resume:${auth.session.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  try {
    const body = resumeSchema.parse(await request.json());
    const worker = demoStore.getWorkerByIdOrCode(body.workerId);
    if (!worker) return NextResponse.json({ error: "Worker not found" }, { status: 404 });
    const resume = await runWorkResumeAI({ worker, locale: body.locale });
    return NextResponse.json({ ok: true, resume });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Resume generation failed" },
      { status: 400 }
    );
  }
}
