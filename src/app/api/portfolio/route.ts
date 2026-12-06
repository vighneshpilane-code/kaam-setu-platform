import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo/store";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";
import { LOCALES, TRADES } from "@/lib/types";

const createPortfolioSchema = z.object({
  workerId: z.string().min(4),
  title: z.string().trim().min(3).max(120),
  category: z.enum(TRADES),
  description: z.string().trim().min(5).max(500),
  skillsShown: z.array(z.string().trim().min(2)).min(1).max(8),
  mediaType: z.enum(["image", "video"]).default("image"),
  beforeUrl: z.string().optional().nullable(),
  afterUrl: z.string().min(5),
  sha256Hash: z.string().min(8),
  perceptualHash: z.string().min(8),
  exifGeoPresent: z.boolean().default(false),
  exifTimestamp: z.string().optional().nullable(),
  aiQualityScore: z.number().int().min(0).max(100).default(82),
  aiAuthenticityScore: z.number().int().min(0).max(100).default(80),
  authenticityNotes: z.string().optional().nullable(),
  language: z.enum(LOCALES).default("en"),
});

const reorderSchema = z.object({
  workerId: z.string().min(4),
  orderedIds: z.array(z.string().min(3)).min(1),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = createPortfolioSchema.parse(await request.json());
    const res = demoStore.addPortfolioItem(body.workerId, {
      title: sanitizePlainText(body.title, 120),
      category: body.category,
      description: sanitizePlainText(body.description, 500),
      skillsShown: body.skillsShown.map((s) => sanitizePlainText(s, 40)),
      mediaType: body.mediaType,
      beforeUrl: body.beforeUrl || null,
      afterUrl: body.afterUrl,
      sha256Hash: body.sha256Hash,
      perceptualHash: body.perceptualHash,
      exifGeoPresent: body.exifGeoPresent,
      exifTimestamp: body.exifTimestamp || null,
      aiQualityScore: body.aiQualityScore,
      aiAuthenticityScore: body.aiAuthenticityScore,
      authenticityNotes: body.authenticityNotes || null,
      verifiedBySite: body.exifGeoPresent && body.aiAuthenticityScore >= 75,
      language: body.language,
    });

    if (!res) {
      return NextResponse.json({ error: "Worker not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save portfolio item" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  try {
    const body = reorderSchema.parse(await request.json());
    const worker = demoStore.reorderPortfolio(body.workerId, body.orderedIds);
    if (!worker) {
      return NextResponse.json({ error: "Worker not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, portfolio: worker.portfolio });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reorder failed" },
      { status: 400 }
    );
  }
}
