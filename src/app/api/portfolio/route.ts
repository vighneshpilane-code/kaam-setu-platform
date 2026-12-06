import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { validateMediaPayload } from "@/lib/security/upload";
import { syncPortfolioToSupabase, syncWorkerToSupabase } from "@/lib/supabase/sync";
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
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("worker");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");

  try {
    const body = createPortfolioSchema.parse(await request.json());
    const target = demoStore.getWorkerByIdOrCode(body.workerId);
    if (!target) return NextResponse.json({ error: "Worker not found" }, { status: 404 });

    if (target.profileId !== auth.session.userId) {
      await recordSecurityEvent({
        actorId: auth.session.userId,
        actorRole: auth.session.role,
        eventType: "portfolio.upload_idor_blocked",
        targetType: "worker",
        targetId: target.id,
        ip,
        userAgent: ua,
        outcome: "blocked",
      });
      return NextResponse.json(
        { error: "Forbidden: cannot modify another worker's portfolio." },
        { status: 403 }
      );
    }

    if (body.afterUrl.startsWith("data:")) {
      const mime = body.afterUrl.slice(5, body.afterUrl.indexOf(";"));
      const check = validateMediaPayload({
        base64: body.afterUrl,
        mimeType: mime,
        kind: "media",
      });
      if (!check.ok) {
        await recordSecurityEvent({
          actorId: auth.session.userId,
          actorRole: auth.session.role,
          eventType: "portfolio.magic_byte_rejected",
          ip,
          userAgent: ua,
          outcome: "blocked",
          details: { reason: check.reason },
        });
        return NextResponse.json(
          { error: check.reason || "Unsafe upload blocked" },
          { status: 400 }
        );
      }
    }

    const res = demoStore.addPortfolioItem(target.id, {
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
      authenticityNotes: body.authenticityNotes
        ? sanitizePlainText(body.authenticityNotes, 300)
        : null,
      verifiedBySite: body.exifGeoPresent && body.aiAuthenticityScore >= 75,
      language: body.language,
    });

    if (res) {
      await syncPortfolioToSupabase(res.item);
      await syncWorkerToSupabase(res.worker);
    }

    await recordSecurityEvent({
      actorId: auth.session.userId,
      actorRole: auth.session.role,
      eventType: "portfolio.added",
      targetType: "portfolio",
      targetId: res?.item.id,
      ip,
      userAgent: ua,
      outcome: "allowed",
    });

    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save portfolio item" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const auth = await requireSession("worker");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = reorderSchema.parse(await request.json());
    const target = demoStore.getWorkerByIdOrCode(body.workerId);
    if (!target) return NextResponse.json({ error: "Worker not found" }, { status: 404 });
    if (target.profileId !== auth.session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const worker = demoStore.reorderPortfolio(target.id, body.orderedIds);
    return NextResponse.json({ ok: true, portfolio: worker?.portfolio });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reorder failed" },
      { status: 400 }
    );
  }
}
