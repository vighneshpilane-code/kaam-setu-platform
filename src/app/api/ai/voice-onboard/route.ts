import { NextResponse } from "next/server";
import { z } from "zod";
import { runVoiceOnboardingAI } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { getClientIpFromRequest } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { validateMediaPayload } from "@/lib/security/upload";
import { LOCALES } from "@/lib/types";

const voiceSchema = z.object({
  audioBase64: z.string().optional(),
  mimeType: z.string().optional(),
  transcript: z.string().max(1500).optional(),
  locale: z.enum(LOCALES).default("hi"),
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
  const rl = checkRateLimit(`voice:${auth.session.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = voiceSchema.parse(await request.json());
    if (body.audioBase64 && body.mimeType) {
      const check = validateMediaPayload({
        base64: body.audioBase64,
        mimeType: body.mimeType,
        kind: "audio",
      });
      if (!check.ok) {
        return NextResponse.json({ error: check.reason || "Invalid audio" }, { status: 400 });
      }
    }
    const result = await runVoiceOnboardingAI(body);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice extraction failed" },
      { status: 400 }
    );
  }
}
