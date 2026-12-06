import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { isDemoMode } from "@/lib/env";
import type { LocaleCode } from "@/lib/types";

export interface EmailInboxPreview {
  to: string;
  from: string;
  subject: string;
  code: string;
  text: string;
  sentAt: string;
  providerNote: string;
}

export interface EmailDispatchResult {
  ok: boolean;
  deliveredVia: "resend" | "smtp" | "demo_inbox";
  error?: string;
  demoInboxPreview?: EmailInboxPreview;
}

export function generateSecureNumericOtp(): string {
  return String(crypto.randomInt(100_000, 1_000_000));
}

function buildLocalizedOtpEmail(params: {
  otp: string;
  locale: LocaleCode;
  displayName?: string;
  role: "worker" | "customer";
}): { subject: string; text: string; html: string } {
  const greeting = params.displayName
    ? params.displayName
    : params.role === "worker"
      ? "Skilled Partner"
      : "Valued Member";

  if (params.locale === "mr") {
    const subject = `काम-सेतू (KAAM-SETU) सत्यापन OTP: ${params.otp}`;
    const text = `नमस्कार ${greeting},\n\nतुमचा काम-सेतू लॉगिन OTP आहे: ${params.otp}\nहा कोड ५ मिनिटांसाठी वैध आहे.\nसुरक्षेसाठी हा कोड कोणाशीही शेअर करू नका.\n\n— काम-सेतू सुरक्षा पथक`;
    const html = renderOtpHtmlCard({
      title: "काम-सेतू · ईमेल OTP पडताळणी",
      subtitle: `नमस्कार ${escapeHtml(greeting)}, तुमचा डिजिटल वर्क पासपोर्ट सुरक्षित ठेवण्यासाठी खालील ६-अंकी कोड वापरा.`,
      otp: params.otp,
      validityNote: "हा OTP पुढील ५ मिनिटांसाठी वैध आहे आणि फक्त एकदाच वापरता येईल.",
      warning: "तुमचा OTP किंवा पासकी कोणाशीही शेअर करू नका.",
    });
    return { subject, text, html };
  }

  if (params.locale === "hi") {
    const subject = `काम-सेतु (KAAM-SETU) सत्यापन OTP: ${params.otp}`;
    const text = `नमस्ते ${greeting},\n\nआपका काम-सेतु लॉगिन OTP है: ${params.otp}\nयह कोड 5 मिनट के लिए मान्य है।\nकृपया इसे किसी के साथ साझा न करें।\n\n— काम-सेतु सुरक्षा टीम`;
    const html = renderOtpHtmlCard({
      title: "काम-सेतु · ईमेल OTP सत्यापन",
      subtitle: `नमस्ते ${escapeHtml(greeting)}, अपने डिजिटल वर्क पासपोर्ट में साइन-इन करने के लिए यह 6-अंकों का कोड दर्ज करें।`,
      otp: params.otp,
      validityNote: "यह OTP अगले 5 मिनट तक मान्य है और केवल एक बार उपयोग होगा।",
      warning: "अपना OTP किसी के साथ भी साझा न करें।",
    });
    return { subject, text, html };
  }

  const subject = `KAAM-SETU Verification Code: ${params.otp}`;
  const text = `Hello ${greeting},\n\nYour KAAM-SETU verification OTP is: ${params.otp}\nValid for 5 minutes (single-use).\nNever share this verification code with anyone.\n\n— KAAM-SETU Security Team`;
  const html = renderOtpHtmlCard({
    title: "KAAM-SETU · Email OTP Verification",
    subtitle: `Hello ${escapeHtml(greeting)}, enter this 6-digit single-use code to verify your Work Passport session.`,
    otp: params.otp,
    validityNote: "Expires in 5 minutes · Protected by HMAC-SHA256 + 5-attempt lockout.",
    warning: "Never share this OTP with anyone calling on behalf of support or contractors.",
  });
  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderOtpHtmlCard(opts: {
  title: string;
  subtitle: string;
  otp: string;
  validityNote: string;
  warning: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#fffbf5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#14212b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #d9cfc2;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:linear-gradient(135deg,#14212b,#0d6e6e);padding:20px 24px;color:#ffffff;">
        <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#ffd166;font-weight:700;">Har Hunar Ki Pehchaan</div>
        <div style="font-size:20px;font-weight:800;margin-top:4px;">${opts.title}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#14212b;">${opts.subtitle}</p>
        <div style="background:#e6f4f4;border:2px dashed #0d6e6e;border-radius:12px;padding:16px;text-align:center;margin:16px 0;">
          <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:0.35em;color:#084d4d;">${opts.otp}</span>
        </div>
        <p style="margin:0 0 8px;font-size:12px;color:#455663;font-weight:600;">${opts.validityNote}</p>
        <p style="margin:0;font-size:12px;color:#b3261e;font-weight:700;">${opts.warning}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Dispatches a 6-digit OTP email in real time using:
 * 1) Resend HTTP API (`RESEND_API_KEY`), or
 * 2) SMTP via Nodemailer (`SMTP_HOST` + `SMTP_USER` + `SMTP_PASS`, e.g. Gmail App Password), or
 * 3) Interactive Demo Live Inbox Preview (strictly only when `isDemoMode() === true`).
 */
export async function sendEmailOtp(params: {
  email: string;
  otp: string;
  locale: LocaleCode;
  displayName?: string;
  role: "worker" | "customer";
}): Promise<EmailDispatchResult> {
  const from = process.env.EMAIL_FROM || "KAAM-SETU <noreply@kaamsetu.in>";
  const content = buildLocalizedOtpEmail(params);

  // 1. Resend REST API
  const resendKey = process.env.RESEND_API_KEY ?? "";
  if (resendKey.length > 10 && !resendKey.includes("your-resend")) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [params.email],
          subject: content.subject,
          html: content.html,
          text: content.text,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        return { ok: true, deliveredVia: "resend" };
      }
      const errText = await res.text();
      return {
        ok: false,
        deliveredVia: "resend",
        error: `Email delivery provider error (${res.status}): ${errText.slice(0, 140)}`,
      };
    } catch (err) {
      return {
        ok: false,
        deliveredVia: "resend",
        error: err instanceof Error ? err.message : "Failed to connect to Resend email service",
      };
    }
  }

  // 2. Real SMTP via Nodemailer (Gmail App Password, Brevo SMTP, Outlook, etc.)
  const smtpHost = process.env.SMTP_HOST ?? "";
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpUser = process.env.SMTP_USER ?? "";
  const smtpPass = process.env.SMTP_PASS ?? "";
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
      });
      await transporter.sendMail({
        from: from.includes("@") ? from : `KAAM-SETU <${smtpUser}>`,
        to: params.email,
        subject: content.subject,
        text: content.text,
        html: content.html,
      });
      return { ok: true, deliveredVia: "smtp" };
    } catch (err) {
      return {
        ok: false,
        deliveredVia: "smtp",
        error: err instanceof Error ? err.message : "SMTP email dispatch failed",
      };
    }
  }

  // 3. Sandbox fallback: NEVER expose OTP when strict live mode is enabled
  if (!isDemoMode()) {
    return {
      ok: false,
      deliveredVia: "demo_inbox",
      error:
        "Live Email OTP requires RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS in environment variables.",
    };
  }

  return {
    ok: true,
    deliveredVia: "demo_inbox",
    demoInboxPreview: {
      to: params.email,
      from,
      subject: content.subject,
      code: params.otp,
      text: content.text,
      sentAt: new Date().toISOString(),
      providerNote:
        "Sandbox Live Email Preview (set SMTP_HOST/USER/PASS or RESEND_API_KEY to send straight to real inboxes).",
    },
  };
}
