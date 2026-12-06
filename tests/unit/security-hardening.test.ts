import nodemailer from "nodemailer";
import webPush from "web-push";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmailOtp } from "@/lib/email/otp-mailer";
import { dispatchLifecycleNotification } from "@/lib/notifications/dispatch";
import {
  getClientIpFromRequest,
  hashRequestFingerprint,
  listSecurityEventsForActor,
  recordSecurityEvent,
} from "@/lib/security/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security/sanitize";
import { validateMediaPayload } from "@/lib/security/upload";

describe("Security Infrastructure, Rate Limiter, Mailer & Dispatcher", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("enforces sliding-window rate limits, Retry-After calculation, and window reset", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T10:00:00Z"));
    const key = `test-rl-${Date.now()}`;

    const first = checkRateLimit(key, 2, 10_000);
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);

    const second = checkRateLimit(key, 2, 10_000);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const blocked = checkRateLimit(key, 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    vi.advanceTimersByTime(11_000);
    const reset = checkRateLimit(key, 2, 10_000);
    expect(reset.allowed).toBe(true);
    expect(reset.remaining).toBe(1);
  });

  it("validates JPEG/WebP/WebM/MP4 magic bytes and rejects oversized or malformed media", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    expect(
      validateMediaPayload({ base64: jpeg.toString("base64"), mimeType: "image/jpeg" }).ok
    ).toBe(true);

    const webp = Buffer.from("RIFF1234WEBP0000", "ascii");
    expect(
      validateMediaPayload({ base64: webp.toString("base64"), mimeType: "image/webp" }).ok
    ).toBe(true);

    const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02, 0x03, 0x04]);
    expect(
      validateMediaPayload({
        base64: webm.toString("base64"),
        mimeType: "video/webm",
        kind: "media",
      }).ok
    ).toBe(true);

    const mp4 = Buffer.from("\x00\x00\x00\x18ftypisom", "latin1");
    expect(
      validateMediaPayload({ base64: mp4.toString("base64"), mimeType: "video/mp4", kind: "media" })
        .ok
    ).toBe(true);

    const badMime = validateMediaPayload({
      base64: jpeg.toString("base64"),
      mimeType: "image/svg+xml",
    });
    expect(badMime.ok).toBe(false);

    const tiny = validateMediaPayload({
      base64: Buffer.from("abc").toString("base64"),
      mimeType: "image/png",
    });
    expect(tiny.ok).toBe(false);

    const wrongHeader = validateMediaPayload({
      base64: Buffer.from("NOT_A_JPEG_BYTES").toString("base64"),
      mimeType: "image/jpeg",
    });
    expect(wrongHeader.ok).toBe(false);

    const oversized = Buffer.alloc(6 * 1024 * 1024 + 50, 0xff);
    expect(
      validateMediaPayload({ base64: oversized.toString("base64"), mimeType: "image/jpeg" }).ok
    ).toBe(false);
  });

  it("handles Email OTP delivery across demo inbox, Resend mock, and fail-closed production", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");

    const demoMailMr = await sendEmailOtp({
      email: "worker@example.com",
      otp: "123789",
      locale: "mr",
      displayName: "Vithal More",
      role: "worker",
    });
    expect(demoMailMr.ok).toBe(true);
    expect(demoMailMr.deliveredVia).toBe("demo_inbox");
    expect(demoMailMr.demoInboxPreview?.code).toBe("123789");

    const demoMailHi = await sendEmailOtp({
      email: "c@example.com",
      otp: "223344",
      locale: "hi",
      role: "customer",
    });
    expect(demoMailHi.demoInboxPreview?.subject).toContain("223344");

    vi.stubEnv("RESEND_API_KEY", "re_mocked_key_for_test");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "email-1" }), { status: 200 }))
      .mockResolvedValueOnce(new Response("Unauthorized key", { status: 401 }));

    const resendOk = await sendEmailOtp({
      email: "real@example.com",
      otp: "998877",
      locale: "en",
      role: "worker",
    });
    expect(resendOk.ok).toBe(true);
    expect(resendOk.deliveredVia).toBe("resend");

    const resendErr = await sendEmailOtp({
      email: "real@example.com",
      otp: "998877",
      locale: "en",
      role: "worker",
    });
    expect(resendErr.ok).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Resend network throw branch
    fetchSpy.mockRejectedValueOnce(new Error("DNS timeout"));
    const resendNetworkFail = await sendEmailOtp({
      email: "real@example.com",
      otp: "112233",
      locale: "en",
      role: "worker",
    });
    expect(resendNetworkFail.ok).toBe(false);
    expect(resendNetworkFail.error).toContain("DNS timeout");

    // SMTP via Nodemailer success + failure branches
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("SMTP_HOST", "smtp.gmail.com");
    vi.stubEnv("SMTP_PORT", "465");
    vi.stubEnv("SMTP_USER", "mailer@example.com");
    vi.stubEnv("SMTP_PASS", "app-pass-secret");
    const sendMailSpy = vi
      .fn()
      .mockResolvedValueOnce({ messageId: "smtp-1" })
      .mockRejectedValueOnce(new Error("SMTP auth rejected"));
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      sendMail: sendMailSpy,
    } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const smtpOk = await sendEmailOtp({
      email: "smtp.user@example.com",
      otp: "554433",
      locale: "en",
      role: "customer",
    });
    expect(smtpOk.ok).toBe(true);
    expect(smtpOk.deliveredVia).toBe("smtp");

    const smtpFail = await sendEmailOtp({
      email: "smtp.user@example.com",
      otp: "554433",
      locale: "hi",
      role: "customer",
    });
    expect(smtpFail.ok).toBe(false);
    expect(smtpFail.error).toContain("SMTP auth rejected");

    // Strict live mode without email transport fails closed
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://prod.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "a_very_long_live_anon_key_token_123456");
    const liveMissingTransport = await sendEmailOtp({
      email: "prod@example.com",
      otp: "000111",
      locale: "en",
      role: "worker",
    });
    expect(liveMissingTransport.ok).toBe(false);
    expect(liveMissingTransport.demoInboxPreview).toBeUndefined();
  });

  it("records immutable security audit entries, sanitizes text/origins, and dispatches webhooks gracefully", async () => {
    const evt = await recordSecurityEvent({
      actorId: "audit-actor-99",
      actorRole: "worker",
      eventType: "test.audit_event",
      ip: "10.0.0.1, 127.0.0.1",
      userAgent: "VitestAgent",
      outcome: "allowed",
    });
    expect(Object.isFrozen(evt)).toBe(true);
    expect(listSecurityEventsForActor("audit-actor-99", 5).length).toBeGreaterThanOrEqual(1);
    expect(hashRequestFingerprint("test")).toHaveLength(16);

    const req = new Request("http://localhost:3000/api/health", {
      headers: {
        origin: "http://localhost:3000",
        host: "localhost:3000",
        "x-forwarded-for": "1.2.3.4",
      },
    });
    expect(getClientIpFromRequest(req)).toBe("1.2.3.4");
    expect(assertSameOrigin(req)).toBe(true);
    expect(
      assertSameOrigin(
        new Request("http://localhost:3000/api/health", {
          headers: { origin: "https://attacker.tld", host: "localhost:3000" },
        })
      )
    ).toBe(false);
    expect(sanitizePlainText("<b>Hello</b>\x00World", 10)).toBe("HelloWorld");

    vi.stubEnv("N8N_WEBHOOK_URL", "https://n8n.example/webhook");
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "BTestVapidPublicKey");
    vi.stubEnv("VAPID_PRIVATE_KEY", "TestVapidPrivateKey");
    vi.stubEnv("VAPID_SUBJECT", "mailto:support@kaamsetu.in");
    vi.spyOn(webPush, "setVapidDetails").mockImplementation(() => undefined);
    vi.spyOn(webPush, "sendNotification").mockResolvedValueOnce({} as never);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("ok", { status: 200 }));
    const dispatched = await dispatchLifecycleNotification({
      event: "job.posted",
      locale: "en",
      title: "Plumbing work",
      body: "Hadapsar Pune",
      pushSubscription: {
        endpoint: "https://push.example/sub/1",
        keys: { p256dh: "k1", auth: "a1" },
      },
    });
    expect(dispatched.pushSent).toBe(true);
    expect(dispatched.n8nSent).toBe(true);

    vi.spyOn(webPush, "sendNotification").mockRejectedValueOnce(new Error("Gone 410"));
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Webhook down"));
    const failedDispatch = await dispatchLifecycleNotification({
      event: "job.hired",
      locale: "hi",
      title: "Hired",
      body: "Tomorrow",
      pushSubscription: {
        endpoint: "https://push.example/sub/2",
        keys: { p256dh: "k2", auth: "a2" },
      },
    });
    expect(failedDispatch.pushSent).toBe(false);
    expect(failedDispatch.n8nSent).toBe(false);
  });
});
