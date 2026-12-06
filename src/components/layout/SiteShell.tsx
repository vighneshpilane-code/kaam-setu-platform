"use client";

import React, { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Briefcase, Home, LogOut, Mic, Search, ShieldCheck, UserCheck, WifiOff } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { BrandBridgeIcon } from "@/components/icons/TradeIcons";
import { InteractiveTourGuide, TourTriggerButton } from "@/components/onboarding/InteractiveTourGuide";
import { detectBrowserCapabilities, runWithViewTransition } from "@/lib/web/capabilities";
import { flushOfflineQueue, listOfflineQueue } from "@/lib/web/idb-queue";
import { secureFetch } from "@/lib/web/secure-fetch";
import type { DemoSession, LocaleCode } from "@/lib/types";

const LOCALE_LABELS: Array<{ code: LocaleCode; label: string }> = [
  { code: "en", label: "EN" },
  { code: "hi", label: "हिं" },
  { code: "mr", label: "मर" },
];

export function SkipLink() {
  return (
    <a href="#main-content" className="ks-skip-link">
      Skip to main content
    </a>
  );
}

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

    // Service Worker Background Sync message listener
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

export function SiteHeader({ session }: { session: DemoSession | null }) {
  const t = useTranslations("nav");
  const locale = useLocale() as LocaleCode;
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (nextLocale: LocaleCode) => {
    runWithViewTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  return (
    <header className="ks-header-glass ks-no-print">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link
          href="/"
          className="ks-touch-target flex items-center gap-2.5 text-left no-underline"
        >
          <BrandBridgeIcon size={36} />
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[var(--ks-text-primary)]">
              KAAM-SETU
            </span>
            <span className="hidden text-[11px] font-semibold text-[var(--ks-teal)] sm:block">
              Har Hunar Ki Pehchaan
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {session ? (
            <>
              <Link
                href="/workers"
                className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
              >
                {t("findWorkers")}
              </Link>
              <Link
                href="/jobs"
                className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
              >
                {t("jobs")}
              </Link>
              {session.role === "worker" ? (
                <>
                  <Link
                    href="/onboarding"
                    className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
                  >
                    {t("voiceOnboard")}
                  </Link>
                  <Link
                    href="/dashboard/worker"
                    className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
                  >
                    {t("workerDash")}
                  </Link>
                </>
              ) : (
                <Link
                  href="/dashboard/customer"
                  className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
                >
                  {t("customerDash")}
                </Link>
              )}
              <Link
                href="/impact"
                className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
              >
                {t("impact")}
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/"
                className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
              >
                {t("home")}
              </Link>
              <Link
                href="/auth?role=worker&next=/onboarding"
                className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
              >
                {t("voiceOnboard")}
              </Link>
              <Link
                href="/auth?role=customer&next=/workers"
                className="ks-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold hover:bg-[var(--ks-bg-subtle)]"
              >
                {t("findWorkers")}
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <TourTriggerButton />

          <div
            role="group"
            aria-label="Language selector"
            className="flex rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-0.5"
          >
            {LOCALE_LABELS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => switchLocale(item.code)}
                aria-pressed={locale === item.code}
                className={`min-h-[40px] min-w-[38px] rounded-lg px-2 text-xs font-extrabold transition ${
                  locale === item.code
                    ? "bg-[var(--ks-saffron)] text-white"
                    : "text-[var(--ks-text-secondary)] hover:bg-[var(--ks-bg-subtle)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Link
            href="/auth"
            className="ks-touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-3 text-xs font-bold text-[var(--ks-text-primary)] hover:bg-[var(--ks-bg-subtle)]"
          >
            <UserCheck className="h-4 w-4 text-[var(--ks-teal)]" aria-hidden="true" />
            <span className="max-w-[92px] truncate">
              {session ? `${session.displayName.split(" ")[0]} (${session.role === "worker" ? "W" : "C"})` : t("login")}
            </span>
          </Link>

          {session && (
            <button
              type="button"
              onClick={async () => {
                await secureFetch("/api/auth/otp", { method: "DELETE" });
                router.refresh();
              }}
              title="Sign Out"
              aria-label="Sign out"
              className="ks-touch-target hidden items-center rounded-xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-2.5 text-xs font-bold text-[var(--ks-text-secondary)] hover:bg-[var(--ks-bg-subtle)] sm:inline-flex"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <InteractiveTourGuide />
    </header>
  );
}

export function MobileBottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  const items = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/workers", label: t("findWorkers"), icon: Search },
    { href: "/onboarding", label: t("voiceOnboard"), icon: Mic },
    { href: "/jobs", label: t("jobs"), icon: Briefcase },
    { href: "/impact", label: t("impact"), icon: ShieldCheck },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="ks-bottom-nav ks-no-print grid grid-cols-5 md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`ks-touch-target flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-bold ${
              active ? "text-[var(--ks-saffron)]" : "text-[var(--ks-text-secondary)]"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="ks-no-print border-t border-[var(--ks-border)] bg-[var(--ks-bg-subtle)] px-4 py-8 text-sm text-[var(--ks-text-secondary)]">
      <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
        <div>
          <p className="font-extrabold text-[var(--ks-text-primary)]">
            KAAM-SETU · Har Hunar Ki Pehchaan
          </p>
          <p className="mt-1 text-xs">
            Built for PromptWars × HackAegis × DYPTC. Empowering India&apos;s informal workforce
            with verifiable Ed25519 Work Passports, voice onboarding, and fair local hiring.
          </p>
        </div>
        <div>
          <p className="font-bold text-[var(--ks-text-primary)]">Trust & DPDP Safeguards</p>
          <ul className="mt-1 space-y-1 text-xs">
            <li>Phone numbers masked until hire accepted</li>
            <li>Reviews locked to confirmed job completion</li>
            <li>eKYC badge clearly labelled simulated in Demo Mode</li>
          </ul>
        </div>
        <address className="not-italic">
          <p className="font-bold text-[var(--ks-text-primary)]">Grievance & Support</p>
          <p className="mt-1 text-xs">Pune · Mumbai · Nagpur · Delhi · Bengaluru · Lucknow</p>
          <p className="mt-1 text-xs">support@kaamsetu.in · Helpline: 1800-000-SETU (Demo)</p>
        </address>
      </div>
    </footer>
  );
}
