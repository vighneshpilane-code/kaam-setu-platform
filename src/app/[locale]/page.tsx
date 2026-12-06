import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, HardHat, Lock, Mic, QrCode, Search, ShieldCheck, Sparkles, Star, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TradeIcon } from "@/components/icons/TradeIcons";
import { HeroPassportLoader } from "@/components/home/HeroPassportLoader";
import { Badge, Card } from "@/components/ui/Primitives";
import { QrScanner } from "@/components/workers/QrScanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { formatInr } from "@/lib/format";
import { TRADES, type LocaleCode } from "@/lib/types";

export default async function HomePage() {
  const [t, locale, session] = await Promise.all([
    getTranslations(),
    getLocale() as Promise<LocaleCode>,
    getActiveSession(),
  ]);

  const impact = demoStore.getImpactMetrics();
  const featuredWorkers = session ? demoStore.getWorkers().slice(0, 3) : [];

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="ks-hero-gradient rounded-3xl border border-[var(--ks-border)] p-6 shadow-[var(--ks-shadow-md)] sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <Badge tone="teal">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t("hero.badge")}
            </Badge>
            <h1 className="text-[var(--ks-text-2xl)] font-extrabold leading-tight tracking-tight">
              {t("hero.title")}
            </h1>
            <p className="max-w-2xl text-base text-[var(--ks-text-secondary)]">
              {t("hero.description")}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={session?.role === "worker" ? "/onboarding" : "/auth?role=worker&next=/onboarding"}
                className="ks-touch-target inline-flex items-center gap-2 rounded-2xl bg-[var(--ks-saffron)] px-6 py-3.5 text-base font-extrabold text-white shadow-[var(--ks-shadow-glow)] transition hover:bg-[var(--ks-saffron-strong)]"
              >
                <Mic className="h-5 w-5" aria-hidden="true" />
                {t("hero.ctaVoice")}
              </Link>
              <Link
                href={session ? "/workers" : "/auth?role=customer&next=/workers"}
                className="ks-touch-target inline-flex items-center gap-2 rounded-2xl bg-[var(--ks-teal)] px-6 py-3.5 text-base font-extrabold text-white transition hover:bg-[var(--ks-teal-strong)]"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
                {t("hero.ctaDiscover")}
              </Link>
              {session ? (
                <Link
                  href="/verify/KS-MH-PUN-000101"
                  className="ks-touch-target inline-flex items-center gap-2 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-5 py-3.5 text-base font-bold"
                >
                  <QrCode className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
                  {t("hero.ctaScanQr")}
                </Link>
              ) : (
                <Link
                  href="/auth"
                  className="ks-touch-target inline-flex items-center gap-2 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] px-5 py-3.5 text-base font-bold"
                >
                  <Lock className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
                  {t("nav.login")}
                </Link>
              )}
            </div>
          </div>

          {/* Media + Captions showcase + Animated Live Passport Flow */}
          <div className="space-y-3">
            <HeroPassportLoader />
            <figure className="space-y-2 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-3">
              <picture>
                <source srcSet="/images/hero-poster.svg" sizes="(max-width: 768px) 100vw, 45vw" type="image/svg+xml" />
                <img
                  src="/images/hero-poster.svg"
                  srcSet="/images/hero-poster.svg 800w"
                  sizes="(max-width: 768px) 100vw, 45vw"
                  alt="KAAM-SETU Verified Digital Work Passport overview"
                  width={800}
                  height={450}
                  fetchPriority="high"
                  decoding="async"
                  className="aspect-video w-full rounded-xl object-cover"
                />
              </picture>
              <details className="rounded-xl bg-[var(--ks-bg-subtle)] px-3 py-2 text-xs">
                <summary className="cursor-pointer font-bold text-[var(--ks-teal-strong)]">
                  Multilingual Captions & Site Intro Track (EN / HI / MR)
                </summary>
                <video
                  controls
                  preload="metadata"
                  poster="/images/hero-poster.svg"
                  aria-label="KAAM-SETU voice introduction"
                  className="mt-2 aspect-video w-full rounded-lg bg-black"
                >
                  <track kind="captions" src="/captions/voice-intro-hi.vtt" srcLang="hi" label="हिंदी" default />
                  <track kind="captions" src="/captions/voice-intro-mr.vtt" srcLang="mr" label="मराठी" />
                  <track kind="captions" src="/captions/voice-intro-en.vtt" srcLang="en" label="English" />
                </video>
              </details>
              <figcaption className="flex items-center justify-between px-1 text-xs font-semibold text-[var(--ks-text-secondary)]">
                <span>{t("brand.tagline")}</span>
                <span>WCAG 2.2 AA · 3G Ready</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Target Audience Showcase: Who Is KAAM-SETU For? */}
      <section aria-labelledby="audience-heading" className="space-y-4">
        <div>
          <h2 id="audience-heading" className="text-xl font-extrabold sm:text-2xl">
            {t("audience.heading")}
          </h2>
          <p className="text-sm text-[var(--ks-text-secondary)]">{t("audience.subheading")}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col justify-between border-2 border-[var(--ks-saffron)]/40 bg-[var(--ks-saffron-soft)]/30">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--ks-saffron)] px-3 py-1.5 text-xs font-extrabold text-white">
                <HardHat className="h-4 w-4" aria-hidden="true" />
                {t("audience.workerTitle")}
              </div>
              <p className="text-sm leading-relaxed">{t("audience.workerDesc")}</p>
            </div>
            <Link
              href={session?.role === "worker" ? "/dashboard/worker" : "/auth?role=worker&next=/onboarding"}
              className="ks-touch-target mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--ks-saffron-strong)] underline"
            >
              {t("audience.workerCta")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card className="flex flex-col justify-between border-2 border-[var(--ks-teal)]/40 bg-[var(--ks-teal-soft)]/35">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--ks-teal)] px-3 py-1.5 text-xs font-extrabold text-white">
                <Users className="h-4 w-4" aria-hidden="true" />
                {t("audience.customerTitle")}
              </div>
              <p className="text-sm leading-relaxed">{t("audience.customerDesc")}</p>
            </div>
            <Link
              href={session?.role === "customer" ? "/dashboard/customer" : "/auth?role=customer&next=/workers"}
              className="ks-touch-target mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--ks-teal-strong)] underline"
            >
              {t("audience.customerCta")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>
        </div>
      </section>

      {/* Icon-First Trade Carousel (public trade categories only — zero worker PII) */}
      <section aria-labelledby="trades-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="trades-heading" className="text-xl font-extrabold">
            {t("trades.all")}
          </h2>
          <Link
            href={session ? "/workers" : "/auth?role=customer&next=/workers"}
            className="text-sm font-bold text-[var(--ks-saffron)]"
          >
            {session ? "View all verified profiles →" : "Sign in to view profiles →"}
          </Link>
        </div>
        <div className="ks-snap-carousel">
          {TRADES.map((trade, index) => (
            <Link
              key={trade}
              href={session ? `/workers?trade=${trade}` : `/auth?role=customer&next=/workers?trade=${trade}`}
              style={{ "--ks-stagger": index } as React.CSSProperties}
              className="ks-touch-target ks-stagger-item ks-trade-card flex min-w-[132px] flex-col items-center gap-2 rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-4 text-center shadow-[var(--ks-shadow-sm)] hover:border-[var(--ks-saffron)]"
            >
              <div className="ks-trade-icon grid h-12 w-12 place-items-center rounded-xl bg-[var(--ks-saffron-soft)] text-[var(--ks-saffron-strong)]">
                <TradeIcon trade={trade} size={26} />
              </div>
              <span className="text-sm font-extrabold capitalize">{t(`trades.${trade}`)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Conditional Member Content: Full profiles shown ONLY AFTER login */}
      {session ? (
        <>
          <section aria-labelledby="featured-heading" className="ks-scroll-reveal space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="featured-heading" className="text-xl font-extrabold">
                  Verified Digital Work Passports
                </h2>
                <p className="text-sm text-[var(--ks-text-secondary)]">
                  Transparent 0–100 Trust Score · Before/after site proof · Cryptographic Ed25519 QR
                </p>
              </div>
              <Link
                href="/workers"
                className="inline-flex items-center gap-1 text-sm font-bold text-[var(--ks-teal)]"
              >
                Open Discovery & Map <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {featuredWorkers.map((w) => (
                <Card key={w.id} className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="ks-verified-ribbon">Trust {w.trustScore}/100</span>
                      <span className="font-mono text-xs text-[var(--ks-text-secondary)]">
                        {w.workerCode}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-extrabold">{w.displayName}</h3>
                    <p className="text-xs font-semibold capitalize text-[var(--ks-text-secondary)]">
                      {w.primaryTrade} · {w.area}, {w.city} · {w.yearsExperience} yrs
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm">{w.bio}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--ks-border)] pt-3 text-sm">
                    <span className="flex items-center gap-1 font-bold">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                      {w.avgRating.toFixed(1)} · {formatInr(w.dailyRateInr, locale)}/day
                    </span>
                    <Link
                      href={`/workers/${w.workerCode}`}
                      className="font-extrabold text-[var(--ks-saffron)] underline"
                    >
                      Open Passport
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <QrScanner />
            <Card className="flex flex-col justify-between bg-gradient-to-br from-[#14212B] to-[#0D6E6E] text-white">
              <div className="space-y-3">
                <Badge tone="saffron">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Measurable Pilot Impact (Seeded + Live)
                </Badge>
                <h2 className="text-2xl font-extrabold">
                  From Invisible Daily Wager to Verifiable Digital Professional
                </h2>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl bg-white/10 p-3">
                    <span className="block text-xs text-teal-100">Workers Onboarded</span>
                    <strong className="text-2xl font-extrabold">
                      {impact.workersOnboardedTotal.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <span className="block text-xs text-teal-100">Avg Earnings Uplift</span>
                    <strong className="text-2xl font-extrabold">
                      +{impact.avgEarningsUpliftPercent}%
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <span className="block text-xs text-teal-100">Voice-Created Profiles</span>
                    <strong className="text-2xl font-extrabold">{impact.voiceCreatedPercent}%</strong>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <span className="block text-xs text-teal-100">Avg Voice Onboarding</span>
                    <strong className="text-2xl font-extrabold">{impact.avgOnboardingSeconds}s</strong>
                  </div>
                </div>
              </div>
              <Link
                href="/impact"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#FFD166] underline"
              >
                Explore Full Impact Dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          </div>
        </>
      ) : (
        <Card className="border-2 border-[var(--ks-teal)]/40 bg-gradient-to-br from-[#14212B] to-[#0D6E6E] p-6 text-white sm:p-8">
          <div className="grid items-center gap-6 md:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-3">
              <Badge tone="saffron">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy-First Access · Protected Until Sign-In
              </Badge>
              <h2 className="text-2xl font-extrabold">
                Sign In with Mobile OTP to Unlock Verified Worker Profiles & Jobs
              </h2>
              <p className="text-sm text-teal-50">
                To protect worker dignity, phone numbers, exact localities, site portfolios, and
                live job boards are never exposed publicly without authentication.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/auth"
                  className="ks-touch-target inline-flex items-center gap-2 rounded-xl bg-[var(--ks-saffron)] px-5 py-3 text-sm font-extrabold text-white"
                >
                  Sign In / Register with OTP <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 p-3">
                <span className="block text-xs text-teal-100">Workers Onboarded</span>
                <strong className="text-2xl font-extrabold">
                  {impact.workersOnboardedTotal.toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="block text-xs text-teal-100">Avg Earnings Uplift</span>
                <strong className="text-2xl font-extrabold">
                  +{impact.avgEarningsUpliftPercent}%
                </strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="block text-xs text-teal-100">Voice-Created</span>
                <strong className="text-2xl font-extrabold">{impact.voiceCreatedPercent}%</strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="block text-xs text-teal-100">Avg Onboarding</span>
                <strong className="text-2xl font-extrabold">{impact.avgOnboardingSeconds}s</strong>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
