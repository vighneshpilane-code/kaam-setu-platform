import { NextResponse } from "next/server";
import { z } from "zod";
import { runPhotoPortfolioAI } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { validateMediaPayload } from "@/lib/security/upload";
import { LOCALES, TRADES } from "@/lib/types";

const photoSchema = z.object({
  imageBase64: z.string().optional(),
  mimeType: z.string().optional(),
  captionHint: z.string().max(300).optional(),
  tradeHint: z.enum(TRADES).optional(),
  locale: z.enum(LOCALES).default("hi"),
  sha256Hash: z.string().min(8),
  perceptualHash: z.string().min(8),
  exifGeoPresent: z.boolean().default(false),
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
  const rl = checkRateLimit(`photo:${auth.session.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = photoSchema.parse(await request.json());
    if (body.imageBase64 && body.mimeType) {
      const check = validateMediaPayload({
        base64: body.imageBase64,
        mimeType: body.mimeType,
        kind: "media",
      });
      if (!check.ok) {
        return NextResponse.json(
          { error: check.reason || "Invalid media payload" },
          { status: 400 }
        );
      }
    }

    const existingItems = demoStore.getWorkers().flatMap((w) => w.portfolio);
    const isDuplicate = existingItems.some(
      (item) => item.sha256Hash === body.sha256Hash || item.perceptualHash === body.perceptualHash
    );

    const analysis = await runPhotoPortfolioAI(body);
    return NextResponse.json({
      ok: true,
      isDuplicate,
      analysis: {
        ...analysis,
        authenticityScore: isDuplicate
          ? Math.max(15, analysis.authenticityScore - 55)
          : analysis.authenticityScore,
        authenticityNotes: isDuplicate
          ? `Warning: Perceptual/SHA-256 duplicate detected in existing portfolio ledger. ${analysis.authenticityNotes}`
          : analysis.authenticityNotes,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Photo analysis failed" },
      { status: 400 }
    );
  }
}
