import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_DEMO_MODE: z.string().optional().default("true"),
  DEMO_FIXED_OTP: z.string().optional().default("123456"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL_FLASH: z.string().optional().default("gemini-2.5-flash"),
  GEMINI_MODEL_PRO: z.string().optional().default("gemini-2.5-pro"),
  GEMINI_MODEL_EMBEDDING: z.string().optional().default("text-embedding-004"),
  CREDENTIAL_SIGNING_PRIVATE_JWK: z.string().optional().default(""),
  NEXT_PUBLIC_CREDENTIAL_PUBLIC_JWK: z.string().optional().default(""),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().optional().default(""),
  VAPID_SUBJECT: z.string().optional().default("mailto:support@kaamsetu.in"),
  N8N_WEBHOOK_URL: z.string().optional().default(""),
  N8N_WEBHOOK_SECRET: z.string().optional().default("kaamsetu-n8n-webhook-secret"),
  RESEND_API_KEY: z.string().optional().default(""),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  EMAIL_FROM: z.string().optional().default("KAAM-SETU <noreply@kaamsetu.in>"),
  CSRF_SECRET: z.string().optional().default("change-me-in-production-32-chars-minimum"),
  AI_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).default(20),
});

export function getServerEnv() {
  return serverEnvSchema.parse(process.env);
}

export function isEmailDeliveryConfigured(): boolean {
  const resend = process.env.RESEND_API_KEY ?? "";
  const smtpHost = process.env.SMTP_HOST ?? "";
  const smtpUser = process.env.SMTP_USER ?? "";
  const smtpPass = process.env.SMTP_PASS ?? "";
  return Boolean(
    (resend.length > 10 && !resend.includes("your-resend")) ||
      (smtpHost && smtpUser && smtpPass)
  );
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return (
    url.startsWith("https://") &&
    !url.includes("your-project-ref") &&
    anon.length > 20 &&
    !anon.includes("your-supabase")
  );
}

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false" && isSupabaseConfigured()) {
    return false;
  }
  return true;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY ?? "";
  return key.length > 12 && !key.includes("your-gemini");
}

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT
  );
}
