import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

const subSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(4),
    auth: z.string().min(4),
  }),
});

export async function POST(request: Request) {
  try {
    const body = subSchema.parse(await request.json());
    const session = await getActiveSession();
    const userId = session?.userId || "20000000-0000-4000-8000-000000000001";
    const saved = demoStore.savePushSubscription({ userId, ...body });
    return NextResponse.json({ ok: true, subscription: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid push subscription" },
      { status: 400 }
    );
  }
}
