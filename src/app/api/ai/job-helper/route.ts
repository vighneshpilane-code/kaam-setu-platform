import { NextResponse } from "next/server";
import { z } from "zod";
import { runJobHelperAI } from "@/lib/ai/services";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/sanitize";
import { LOCALES } from "@/lib/types";

const helperSchema = z.object({
  roughNeed: z.string().trim().min(4).max(800),
  city: z.string().trim().max(60).optional(),
  locale: z.enum(LOCALES).default("en"),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const ip = request.headers.get("x-forwarded-for") || "local-demo";
  const rl = checkRateLimit(`jobhelper:${ip}`);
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
