"use client";

import React, { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, CheckCircle2, RefreshCw, ShieldCheck, UploadCloud } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { PortfolioManager } from "@/components/portfolio/PortfolioManager";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { IdCardExporter } from "@/components/workers/IdCardExporter";
import { formatDateLocalized } from "@/lib/format";
import { flushOfflineQueue, listOfflineQueue } from "@/lib/web/idb-queue";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { JobApplication, LocaleCode, NotificationItem, WorkerProfile } from "@/lib/types";

export function WorkerDashboardClient({
  initialWorker,
  applications,
  notifications,
}: {
  initialWorker: WorkerProfile;
  applications: JobApplication[];
  notifications: NotificationItem[];
}) {
  const t = useTranslations("workerDash");
  const locale = useLocale() as LocaleCode;
  const [worker, setWorker] = useState<WorkerProfile>(initialWorker);
  const [last4, setLast4] = useState("4821");
  const [kycBusy, setKycBusy] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [pushStatus, setPushStatus] = useState<string>(t("enablePush"));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void listOfflineQueue().then((q) => setQueueCount(q.length));
  }, []);

  const runSimulatedEkyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setKycBusy(true);
    setNotice(null);
    try {
      const res = await secureFetch("/api/workers/ekyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId: worker.id, last4Digits: last4 }),
      });
      const json = (await res.json()) as { worker?: WorkerProfile; simulatedNotice?: string };
      if (json.worker) {
        setWorker(json.worker);
        setNotice(json.simulatedNotice || t("ekycSuccess"));
      }
    } finally {
      setKycBusy(false);
    }
  };

  const subscribePush = async () => {
    if (!("Notification" in window)) {
      setPushStatus(t("pushUnsupported"));
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setPushStatus(t("pushBlocked"));
      return;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapid) {
        setPushStatus(t("pushDemoAlerts"));
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapid,
      });
      const raw = sub.toJSON();
      await secureFetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: raw.endpoint,
          keys: raw.keys,
        }),
      });
      setPushStatus(t("pushSubscribed"));
    } catch {
      setPushStatus(t("pushDemoMode"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="saffron">{t("hubBadge", { code: worker.workerCode })}</Badge>
          <h1 className="mt-1 text-2xl font-extrabold">{worker.displayName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={subscribePush}>
            <Bell className="h-4 w-4" aria-hidden="true" />
            {pushStatus}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={async () => {
              const res = await flushOfflineQueue();
              setQueueCount(res.remaining);
              setNotice(t("syncedNotice", { count: res.synced }));
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("offlineQueueBtn", { count: queueCount })}
          </Button>
        </div>
      </div>

      {notice && (
        <output className="block rounded-xl border border-[var(--ks-teal)] bg-[var(--ks-teal-soft)] p-3 text-sm font-bold">
          {notice}
        </output>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ks-trust-meter
          score={String(worker.trustScore)}
          label={t("liveTrustLabel")}
          breakdown={JSON.stringify(worker.trustBreakdown.components)}
        />

        <div className="space-y-4">
          {!worker.kycVerified ? (
            <Card className="border-2 border-amber-400 bg-amber-50/60 dark:bg-amber-950/30">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <ShieldCheck className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
                {t("ekycTitle")}
              </h2>
              <p className="mt-1 text-xs text-[var(--ks-text-secondary)]">{t("ekycNote")}</p>
              <form onSubmit={runSimulatedEkyc} className="mt-3 flex flex-wrap gap-2">
                <input
                  type="text"
                  pattern="\d{4}"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value)}
                  aria-label="Simulated last 4 digits"
                  className="ks-touch-target w-32 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 font-mono"
                />
                <Button type="submit" disabled={kycBusy}>
                  {kycBusy ? t("ekycVerifying") : t("ekycVerifyBtn")}
                </Button>
              </form>
            </Card>
          ) : (
            <Card className="border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30">
              <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t("ekycDoneBanner", { last4: worker.ekycLast4 || "8812" })}</span>
              </p>
            </Card>
          )}

          <IdCardExporter worker={worker} />
        </div>
      </div>

      <PortfolioManager
        workerId={worker.id}
        tradeHint={worker.primaryTrade}
        initialItems={worker.portfolio}
        editable
        onTrustUpdated={(s) => setWorker((w) => ({ ...w, trustScore: s }))}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <UploadCloud className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
            {t("applicationsTitle", { count: applications.length })}
          </h2>
          <div className="mt-3 space-y-2.5">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ks-border)] p-3 text-sm"
              >
                <div>
                  <Badge tone="teal" className="uppercase">
                    {app.status}
                  </Badge>
                  <p className="mt-1 font-bold">
                    {t("jobItemLabel", { code: app.jobId.slice(-4) })}
                  </p>
                </div>
                <Link
                  href={`/jobs/${app.jobId}`}
                  className="text-xs font-bold text-[var(--ks-saffron)] underline"
                >
                  {t("openPipeline")}
                </Link>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Bell className="h-5 w-5 text-[var(--ks-teal)]" aria-hidden="true" />
            {t("notificationsTitle", { count: notifications.length })}
          </h2>
          <div className="mt-3 space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 font-extrabold">
                  <span>{n.title}</span>
                  <time dateTime={n.createdAt}>{formatDateLocalized(n.createdAt, locale)}</time>
                </div>
                <p className="mt-1 text-[var(--ks-text-secondary)]">{n.body}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
