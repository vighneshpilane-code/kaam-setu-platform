import { NextResponse } from "next/server";
import { z } from "zod";
import { runVoiceOnboardingAI } from "@/lib/ai/services";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/sanitize";
import { LOCALES } from "@/lib/types";

const voiceSchema = z.object({
  audioBase64: z.string().optional(),
  mimeType: z.string().optional(),
  transcript: z.string().max(1500).optional(),
  locale: z.enum(LOCALES).default("hi"),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const ip = request.headers.get("x-forwarded-for") || "local-demo";
  const rl = checkRateLimit(`voice:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = voiceSchema.parse(await request.json());
    const result = await runVoiceOnboardingAI(body);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice extraction failed" },
      { status: 400 }
    );
  }
}
