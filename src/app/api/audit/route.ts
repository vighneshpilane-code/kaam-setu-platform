import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/session";
import { listSecurityEventsForActor } from "@/lib/security/audit";

export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const events = listSecurityEventsForActor(auth.session.userId, 20);
  return NextResponse.json({ events });
}
