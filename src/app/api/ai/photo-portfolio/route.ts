import { NextResponse } from "next/server";
import { z } from "zod";
import { runPhotoPortfolioAI } from "@/lib/ai/services";
import { demoStore } from "@/lib/demo/store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/sanitize";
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
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const ip = request.headers.get("x-forwarded-for") || "local-demo";
  const rl = checkRateLimit(`photo:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = photoSchema.parse(await request.json());
    const existingItems = demoStore.getWorkers().flatMap((w) => w.portfolio);
    const isDuplicate = existingItems.some(
      (item) =>
        item.sha256Hash === body.sha256Hash ||
        item.perceptualHash === body.perceptualHash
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
