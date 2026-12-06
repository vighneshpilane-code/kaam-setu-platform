import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import {
  MobileBottomNav,
  OfflineBanner,
  SiteFooter,
  SiteHeader,
  SkipLink,
} from "@/components/layout/SiteShell";
import { routing } from "@/i18n/routing";
import { getActiveSession } from "@/lib/auth/session";
import { WebComponentsRegistry } from "@/web-components/register";
import "../globals.css";

const notoDevanagari = localFont({
  src: [
    {
      path: "../../../node_modules/@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-wght-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../../../node_modules/@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-latin-wght-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
  ],
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  variable: "--font-noto-devanagari",
});

export const viewport: Viewport = {
  themeColor: "#D95D00",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "KAAM-SETU — Har Hunar Ki Pehchaan. Har Worker Ko Kaam.",
    template: "%s | KAAM-SETU",
  },
  description:
    "Verifiable digital Work Passport, voice-first onboarding, AI portfolio verification, and fair hiring for India's informal workforce.",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
    languages: {
      en: "/",
      hi: "/hi",
      mr: "/mr",
    },
  },
  openGraph: {
    title: "KAAM-SETU — Verifiable Work Passport",
    description: "A worker's skill is a verifiable credential, not a claim.",
    type: "website",
    siteName: "KAAM-SETU",
  },
  twitter: {
    card: "summary_large_image",
    title: "KAAM-SETU — Har Hunar Ki Pehchaan",
    description: "Verified Work Passport & AI Hiring Platform for India's Skilled Workers.",
  },
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const [messages, session] = await Promise.all([getMessages(), getActiveSession()]);

  return (
    <html lang={locale} className={notoDevanagari.variable}>
      <body className="flex min-h-dvh flex-col antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <WebComponentsRegistry />
          <SkipLink />
          <SiteHeader session={session} />
          <OfflineBanner />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 py-6"
          >
            {children}
          </main>
          <SiteFooter />
          <MobileBottomNav session={session} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
