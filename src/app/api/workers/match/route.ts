import { NextResponse } from "next/server";
import { z } from "zod";
import { rankWorkersSmartMatch } from "@/lib/ai/services";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { getClientIpFromRequest } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeWorkerForViewer } from "@/lib/security/sanitize";
import { TRADES } from "@/lib/types";

const matchRequestSchema = z.object({
  query: z.string().trim().min(2).max(400),
  trade: z
    .enum(["all", ...TRADES])
    .optional()
    .default("all"),
  refLat: z.number().optional(),
  refLng: z.number().optional(),
  maxDistanceKm: z.number().min(5).max(500).optional().default(45),
  limit: z.number().int().min(1).max(10).optional().default(5),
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
  const rl = checkRateLimit(`match:${auth.session.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = matchRequestSchema.parse(await request.json());
    const matches = await rankWorkersSmartMatch({
      query: body.query,
      workers: demoStore.getWorkers(),
      tradeFilter: body.trade,
      refLat: body.refLat,
      refLng: body.refLng,
      maxDistanceKm: body.maxDistanceKm,
      limit: body.limit,
    });

    const sanitized = matches.map((m) => ({
      ...m,
      worker: sanitizeWorkerForViewer(
        m.worker,
        auth.session,
        demoStore.canViewPhone(m.worker, auth.session)
      ),
    }));

    return NextResponse.json({ matches: sanitized });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Match request failed" },
      { status: 400 }
    );
  }
}
