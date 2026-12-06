import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth/session";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import type { DemoSession } from "@/lib/types";

export type GuardSuccess = { ok: true; session: DemoSession };
export type GuardFailure = { ok: false; response: NextResponse };

/** Ensures a request carries an active signed session (and valid CSRF token for mutations). */
export async function requireAuthenticatedRoute(
  request: Request,
  options: { requireCsrf?: boolean; roles?: DemoSession["role"][] } = {}
): Promise<GuardSuccess | GuardFailure> {
  if (options.requireCsrf) {
    const csrf = verifyCsrfRequest(request);
    if (!csrf.ok) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: csrf.reason || "Invalid CSRF token" },
          { status: 403 }
        ),
      };
    }
  }

  const session = await getActiveSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (options.roles && !options.roles.includes(session.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden for active role" }, { status: 403 }),
    };
  }

  return { ok: true, session };
}

/** Applies a sliding-window rate limit keyed to the actor and returns 429 + Retry-After if exceeded. */
export function enforceRouteRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  message = "Rate limit exceeded. Please retry shortly."
): NextResponse | null {
  const rl = checkRateLimit(key, maxRequests, windowMs);
  if (rl.allowed) return null;
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSeconds) },
    }
  );
}
