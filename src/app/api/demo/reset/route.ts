import { NextResponse } from "next/server";
import { clearActiveSessionCookie } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { isDemoMode } from "@/lib/env";
import { verifyCsrfRequest } from "@/lib/security/csrf";

/**
 * Sandbox-only reset endpoint for hackathon evaluators to cleanly reset
 * in-memory demo mutations between judge runs. Disabled when DEMO_MODE=false.
 */
export async function POST(request: Request) {
  if (!isDemoMode()) {
    return NextResponse.json({ error: "Demo reset disabled in live mode." }, { status: 403 });
  }
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const stats = demoStore.resetDemoDatabase();
  await clearActiveSessionCookie();
  return NextResponse.json({ ok: true, reset: stats });
}
