import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { verifyCsrfRequest } from "@/lib/security/csrf";

const subSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(4),
    auth: z.string().min(4),
  }),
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
  try {
    const body = subSchema.parse(await request.json());
    const saved = demoStore.savePushSubscription({ userId: auth.session.userId, ...body });
    return NextResponse.json({ ok: true, subscription: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid push subscription" },
      { status: 400 }
    );
  }
}
