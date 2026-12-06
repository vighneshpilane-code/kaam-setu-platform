import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearActiveSessionCookie,
  getActiveSession,
  resolveSessionForPhone,
  setActiveSessionCookie,
} from "@/lib/auth/session";
import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const otpRequestSchema = z.object({
  action: z.enum(["send", "verify", "demo_quick"]),
  phoneE164: z.string().trim().min(8).max(16),
  otp: z.string().trim().optional(),
  role: z.enum(["worker", "customer"]).default("worker"),
  displayName: z.string().trim().max(80).optional(),
  locale: z.enum(["en", "hi", "mr"]).default("hi"),
  dpdpConsent: z.boolean().default(true),
});

export async function GET() {
  const session = await getActiveSession();
  return NextResponse.json({ session });
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  try {
    const body = otpRequestSchema.parse(await request.json());
    if (!body.dpdpConsent && body.action !== "send") {
      return NextResponse.json(
        { error: "DPDP data-ownership consent is required." },
        { status: 400 }
      );
    }

    const demoOtp = process.env.DEMO_FIXED_OTP || "123456";

    if (body.action === "send") {
      if (!isDemoMode() && isSupabaseConfigured()) {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithOtp({ phone: body.phoneE164 });
          if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
          }
          return NextResponse.json({ ok: true, mode: "supabase_sms", message: "OTP sent via SMS." });
        }
      }
      return NextResponse.json({
        ok: true,
        mode: "demo_fixed_otp",
        demoOtpHint: demoOtp,
        message: `Demo OTP ready (${demoOtp}).`,
      });
    }

    if (body.action === "verify") {
      if (!isDemoMode() && isSupabaseConfigured()) {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { error } = await supabase.auth.verifyOtp({
            phone: body.phoneE164,
            token: body.otp || "",
            type: "sms",
          });
          if (error) {
            return NextResponse.json({ error: error.message }, { status: 401 });
          }
        }
      } else if (body.otp !== demoOtp) {
        return NextResponse.json(
          { error: `Invalid OTP. In Demo Mode enter ${demoOtp}.` },
          { status: 401 }
        );
      }
    }

    const session = resolveSessionForPhone({
      phoneE164: body.phoneE164,
      role: body.role,
      displayName: body.displayName ? sanitizePlainText(body.displayName, 80) : undefined,
      locale: body.locale,
      authMethod: body.action === "demo_quick" ? "demo" : "otp",
    });

    await setActiveSessionCookie(session);
    return NextResponse.json({ ok: true, session });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid auth request" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  await clearActiveSessionCookie();
  return NextResponse.json({ ok: true });
}
