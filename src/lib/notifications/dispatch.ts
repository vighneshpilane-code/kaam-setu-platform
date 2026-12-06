import webPush from "web-push";
import { isPushConfigured } from "@/lib/env";
import type { LocaleCode } from "@/lib/types";

export interface LifecycleWebhookPayload {
  event: "job.posted" | "application.shortlisted" | "job.hired" | "review.received";
  locale: LocaleCode;
  jobTitle?: string;
  area?: string;
  budgetMin?: number;
  budgetMax?: number;
  rating?: number;
  trustScore?: number;
  recipientPhone?: string;
  pushSubscription?: { endpoint: string; keys: { p256dh: string; auth: string } };
  title: string;
  body: string;
  url?: string;
}

export async function dispatchLifecycleNotification(
  payload: LifecycleWebhookPayload
): Promise<{ pushSent: boolean; n8nSent: boolean }> {
  let pushSent = false;
  let n8nSent = false;

  if (isPushConfigured() && payload.pushSubscription) {
    try {
      webPush.setVapidDetails(
        process.env.VAPID_SUBJECT!,
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        process.env.VAPID_PRIVATE_KEY!
      );
      await webPush.sendNotification(
        payload.pushSubscription,
        JSON.stringify({
          title: payload.title,
          body: payload.body,
          url: payload.url || "/",
        })
      );
      pushSent = true;
    } catch {
      pushSent = false;
    }
  }

  const n8nUrl = process.env.N8N_WEBHOOK_URL;
  if (n8nUrl && n8nUrl.startsWith("http")) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(n8nUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-kaamsetu-secret": process.env.N8N_WEBHOOK_SECRET || "kaamsetu-n8n-webhook-secret",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(t);
      n8nSent = res.ok;
    } catch {
      n8nSent = false;
    }
  }

  return { pushSent, n8nSent };
}
