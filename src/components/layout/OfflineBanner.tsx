"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { WifiOff } from "lucide-react";
import { detectBrowserCapabilities } from "@/lib/web/capabilities";
import { flushOfflineQueue, listOfflineQueue } from "@/lib/web/idb-queue";

export function OfflineBanner() {
  const t = useTranslations("offline");
  const [online, setOnline] = useState(true);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const refreshQueue = async () => {
    const items = await listOfflineQueue();
    setQueueCount(items.length);
  };

  useEffect(() => {
    setOnline(navigator.onLine);
    const caps = detectBrowserCapabilities();
    setLowBandwidth(caps.lowBandwidthMode);
    void refreshQueue();

    const handleOnline = async () => {
      setOnline(true);
      const res = await flushOfflineQueue();
      if (res.synced > 0) {
        setSyncMessage(`Synced ${res.synced} queued item(s).`);
        setTimeout(() => setSyncMessage(null), 4000);
      }
      await refreshQueue();
    };
    const handleOffline = () => setOnline(false);
    const handleQueueChanged = () => void refreshQueue();

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("kaamsetu:queue-changed", handleQueueChanged);

    const swHandler = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === "KAAMSETU_FLUSH_QUEUE") {
        void handleOnline();
      }
    };
    navigator.serviceWorker?.addEventListener("message", swHandler);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("kaamsetu:queue-changed", handleQueueChanged);
      navigator.serviceWorker?.removeEventListener("message", swHandler);
    };
  }, []);

  if (online && !lowBandwidth && queueCount === 0 && !syncMessage) {
    return null;
  }

  return (
    <aside
      aria-live="polite"
      className="ks-no-print border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {!online
              ? t("offlineBanner")
              : syncMessage
                ? syncMessage
                : lowBandwidth
                  ? `${t("lowBandwidth")} · Images compressed automatically`
                  : `${queueCount} item(s) waiting in offline sync queue`}
          </span>
        </div>
        {queueCount > 0 && online && (
          <button
            type="button"
            onClick={async () => {
              const res = await flushOfflineQueue();
              setSyncMessage(`Synced ${res.synced} item(s).`);
              await refreshQueue();
            }}
            className="rounded-lg bg-amber-900 px-3 py-1 text-xs font-bold text-white"
          >
            {t("syncNow")} ({queueCount})
          </button>
        )}
      </div>
    </aside>
  );
}
