import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearActiveSessionCookie,
  getActiveSession,
  resolveSessionForIdentity,
  setActiveSessionCookie,
} from "@/lib/auth/session";
import { generateSecureNumericOtp, sendEmailOtp } from "@/lib/email/otp-mailer";
import { isDemoMode, isEmailDeliveryConfigured, isSupabaseConfigured } from "@/lib/env";
import { getClientIpFromRequest, recordSecurityEvent } from "@/lib/security/audit";
import { verifyCsrfRequest } from "@/lib/security/csrf";
import { issueOtpChallenge, verifyOtpChallenge } from "@/lib/security/otp-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const otpRequestSchema = z
  .object({
    action: z.enum(["send", "verify"]),
    channel: z.enum(["phone", "email"]).default("phone"),
    mode: z.enum(["signin", "signup"]).default("signin"),
    phoneE164: z
      .string()
      .trim()
      .regex(/^\+?[1-9]\d{7,14}$/, "Enter valid mobile number (+91...)")
      .optional(),
    email: z.string().trim().toLowerCase().email("Enter a valid email address").optional(),
    otp: z.string().trim().optional(),
    role: z.enum(["worker", "customer"]).default("worker"),
    displayName: z.string().trim().max(80).optional(),
    locale: z.enum(["en", "hi", "mr"]).default("hi"),
    dpdpConsent: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.channel === "phone" && !val.phoneE164) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid mobile number (+91...).",
        path: ["phoneE164"],
      });
    }
    if (val.channel === "email" && !val.email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid email address.",
        path: ["email"],
      });
    }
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
    const identifier = body.channel === "email" ? body.email! : body.phoneE164!;

    if (body.action === "send") {
      if (!body.dpdpConsent) {
        return NextResponse.json(
          { error: "Please accept the DPDP privacy & data-ownership consent first." },
          { status: 400 }
        );
      }

      const otpCode =
        body.channel === "email"
          ? generateSecureNumericOtp()
          : process.env.DEMO_FIXED_OTP || "123456";

      const issued = await issueOtpChallenge({
        identifier,
        channel: body.channel,
        otp: otpCode,
        ip,
      });

      if (!issued.ok) {
        await recordSecurityEvent({
          eventType: `auth.${body.channel}_otp_send`,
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

      if (body.channel === "email") {
        // Use Supabase Email OTP only when explicitly in live mode without custom Resend/SMTP override
        if (!isDemoMode() && isSupabaseConfigured() && !isEmailDeliveryConfigured()) {
          const supabase = await createSupabaseServerClient();
          if (supabase) {
            const { error } = await supabase.auth.signInWithOtp({ email: body.email! });
            if (error) {
              return NextResponse.json({ error: error.message }, { status: 400 });
            }
            await recordSecurityEvent({
              eventType: "auth.email_otp_send",
              ip,
              userAgent: ua,
              outcome: "allowed",
              details: { mode: "supabase_email" },
            });
            return NextResponse.json({
              ok: true,
              channel: "email",
              deliveredVia: "supabase",
              cooldownSeconds: issued.cooldownSeconds,
              expiresInSeconds: issued.expiresInSeconds,
              message: `Verification OTP sent to ${body.email}. Check your inbox.`,
            });
          }
        }

        const mail = await sendEmailOtp({
          email: body.email!,
          otp: otpCode,
          locale: body.locale,
          displayName: body.displayName ? sanitizePlainText(body.displayName, 80) : undefined,
          role: body.role,
        });

        if (!mail.ok) {
          await recordSecurityEvent({
            eventType: "auth.email_otp_send",
            ip,
            userAgent: ua,
            outcome: "failed",
            details: { error: mail.error },
          });
          return NextResponse.json(
            { error: mail.error || "Email dispatch failed" },
            { status: 500 }
          );
        }

        await recordSecurityEvent({
          eventType: "auth.email_otp_send",
          ip,
          userAgent: ua,
          outcome: "allowed",
          details: { deliveredVia: mail.deliveredVia },
        });

        return NextResponse.json({
          ok: true,
          channel: "email",
          deliveredVia: mail.deliveredVia,
          cooldownSeconds: issued.cooldownSeconds,
          expiresInSeconds: issued.expiresInSeconds,
          message:
            mail.deliveredVia === "demo_inbox"
              ? `Real-time 6-digit OTP email generated for ${body.email} (open Sandbox Inbox below).`
              : `Real-time 6-digit OTP sent to ${body.email} via ${mail.deliveredVia.toUpperCase()}.`,
          ...(mail.demoInboxPreview ? { demoInboxPreview: mail.demoInboxPreview } : {}),
        });
      }

      // Phone OTP flow
      if (!isDemoMode() && isSupabaseConfigured()) {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithOtp({ phone: body.phoneE164! });
          if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
          }
          await recordSecurityEvent({
            eventType: "auth.phone_otp_send",
            ip,
            userAgent: ua,
            outcome: "allowed",
            details: { mode: "supabase_sms" },
          });
          return NextResponse.json({
            ok: true,
            channel: "phone",
            deliveredVia: "supabase_sms",
            cooldownSeconds: issued.cooldownSeconds,
            expiresInSeconds: issued.expiresInSeconds,
            message: "Verification OTP dispatched via SMS.",
          });
        }
      }

      await recordSecurityEvent({
        eventType: "auth.phone_otp_send",
        ip,
        userAgent: ua,
        outcome: "allowed",
        details: { mode: "demo_hmac_challenge" },
      });

      return NextResponse.json({
        ok: true,
        channel: "phone",
        deliveredVia: "demo_fixed_otp",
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

    const useSupabaseOtpVerify =
      !isDemoMode() &&
      isSupabaseConfigured() &&
      (body.channel === "phone" || !isEmailDeliveryConfigured());

    if (useSupabaseOtpVerify) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { error } =
          body.channel === "email"
            ? await supabase.auth.verifyOtp({
                email: body.email!,
                token: body.otp,
                type: "email",
              })
            : await supabase.auth.verifyOtp({
                phone: body.phoneE164!,
                token: body.otp,
                type: "sms",
              });

        if (error) {
          await recordSecurityEvent({
            eventType: `auth.${body.channel}_otp_verify`,
            ip,
            userAgent: ua,
            outcome: "failed",
            details: { reason: error.message },
          });
          return NextResponse.json({ error: error.message }, { status: 401 });
        }
      }
    } else {
      const check = await verifyOtpChallenge({
        identifier,
        channel: body.channel,
        otp: body.otp,
      });
      if (!check.ok) {
        await recordSecurityEvent({
          eventType: `auth.${body.channel}_otp_verify`,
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

    const { session, isNewWorker } = resolveSessionForIdentity({
      channel: body.channel,
      phoneE164: body.phoneE164,
      email: body.email,
      role: body.role,
      displayName: body.displayName ? sanitizePlainText(body.displayName, 80) : undefined,
      locale: body.locale,
      authMethod: "otp",
    });

    const savedSession = await setActiveSessionCookie(session);
    await recordSecurityEvent({
      actorId: savedSession.userId,
      actorRole: savedSession.role,
      eventType: `auth.${body.channel}_otp_verified`,
      ip,
      userAgent: ua,
      outcome: "allowed",
      details: { isNewWorker, channel: body.channel },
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
