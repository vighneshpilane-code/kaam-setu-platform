import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearActiveSessionCookie,
  getActiveSession,
  resolveSessionForPhone,
  setActiveSessionCookie,
} from "@/lib/auth/session";
import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { issueOtpChallenge, verifyOtpChallenge } from "@/lib/security/otp-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const otpRequestSchema = z.object({
  action: z.enum(["send", "verify"]),
  mode: z.enum(["signin", "signup"]).default("signin"),
  phoneE164: z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, "Enter valid mobile number (+91...)"),
  otp: z.string().trim().optional(),
  role: z.enum(["worker", "customer"]).default("worker"),
  displayName: z.string().trim().max(80).optional(),
  locale: z.enum(["en", "hi", "mr"]).default("hi"),
  dpdpConsent: z.boolean().default(false),
});

export async function GET() {
  const session = await getActiveSession();
  return NextResponse.json({ session });
}

export async function POST(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }

  const ip = getClientIpFromRequest(request);
  const ua = request.headers.get("user-agent");
  const rl = checkRateLimit(`otp:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many auth requests. Wait before retrying." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = otpRequestSchema.parse(await request.json());
    const demoOtp = process.env.DEMO_FIXED_OTP || "123456";

    if (body.action === "send") {
      if (body.mode === "signup" && !body.dpdpConsent) {
        return NextResponse.json(
          { error: "Please accept the DPDP privacy & data-ownership consent first." },
          { status: 400 }
        );
      }

      const issued = await issueOtpChallenge({
        phoneE164: body.phoneE164,
        otp: demoOtp,
        ip,
      });

      if (!issued.ok) {
        await recordSecurityEvent({
          eventType: "auth.otp_send",
          ip,
          userAgent: ua,
          outcome: "locked",
          details: { reason: issued.reason },
        });
        return NextResponse.json(
          { error: issued.reason, retryAfterSeconds: issued.retryAfterSeconds },
          { status: 429, headers: { "Retry-After": String(issued.retryAfterSeconds) } }
        );
      }

      if (!isDemoMode() && isSupabaseConfigured()) {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithOtp({ phone: body.phoneE164 });
          if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
          }
          await recordSecurityEvent({
            eventType: "auth.otp_send",
            ip,
            userAgent: ua,
            outcome: "allowed",
            details: { mode: "supabase_sms" },
          });
          return NextResponse.json({
            ok: true,
            mode: "supabase_sms",
            cooldownSeconds: issued.cooldownSeconds,
            expiresInSeconds: issued.expiresInSeconds,
            message: "Verification OTP dispatched via SMS.",
          });
        }
      }

      await recordSecurityEvent({
        eventType: "auth.otp_send",
        ip,
        userAgent: ua,
        outcome: "allowed",
        details: { mode: "demo_hmac_challenge" },
      });

      return NextResponse.json({
        ok: true,
        mode: "demo_fixed_otp",
        cooldownSeconds: issued.cooldownSeconds,
        expiresInSeconds: issued.expiresInSeconds,
        message: "OTP challenge generated (valid for 5 minutes).",
      });
    }

    // Verify OTP
    if (!body.dpdpConsent) {
      return NextResponse.json(
        { error: "DPDP data-ownership consent is required to sign in." },
        { status: 400 }
      );
    }

    if (!body.otp || !/^\d{6}$/.test(body.otp)) {
      return NextResponse.json({ error: "Enter the 6-digit OTP." }, { status: 400 });
    }

    if (!isDemoMode() && isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { error } = await supabase.auth.verifyOtp({
          phone: body.phoneE164,
          token: body.otp,
          type: "sms",
        });
        if (error) {
          await recordSecurityEvent({
            eventType: "auth.otp_verify",
            ip,
            userAgent: ua,
            outcome: "failed",
            details: { reason: error.message },
          });
          return NextResponse.json({ error: error.message }, { status: 401 });
        }
      }
    } else {
      const check = await verifyOtpChallenge({ phoneE164: body.phoneE164, otp: body.otp });
      if (!check.ok) {
        await recordSecurityEvent({
          eventType: "auth.otp_verify",
          ip,
          userAgent: ua,
          outcome: check.locked ? "locked" : "failed",
          details: { attemptsRemaining: check.attemptsRemaining ?? 0 },
        });
        return NextResponse.json(
          {
            error: check.error || "Invalid OTP",
            locked: check.locked,
            attemptsRemaining: check.attemptsRemaining,
          },
          { status: check.locked ? 429 : 401 }
        );
      }
    }

    const { session, isNewWorker } = resolveSessionForPhone({
      phoneE164: body.phoneE164,
      role: body.role,
      displayName: body.displayName ? sanitizePlainText(body.displayName, 80) : undefined,
      locale: body.locale,
      authMethod: "otp",
    });

    const savedSession = await setActiveSessionCookie(session);
    await recordSecurityEvent({
      actorId: savedSession.userId,
      actorRole: savedSession.role,
      eventType: "auth.otp_verified",
      ip,
      userAgent: ua,
      outcome: "allowed",
      details: { isNewWorker },
    });

    return NextResponse.json({ ok: true, session: savedSession, isNewWorker });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid auth request" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const csrf = verifyCsrfRequest(request);
  if (!csrf.ok) {
    return NextResponse.json({ error: csrf.reason || "Invalid CSRF token" }, { status: 403 });
  }
  const session = await getActiveSession();
  await clearActiveSessionCookie();
  if (session) {
    await recordSecurityEvent({
      actorId: session.userId,
      actorRole: session.role,
      eventType: "auth.sign_out",
      ip: getClientIpFromRequest(request),
      userAgent: request.headers.get("user-agent"),
      outcome: "allowed",
    });
  }
  return NextResponse.json({ ok: true });
}
