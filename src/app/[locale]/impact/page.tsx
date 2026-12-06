import { getTranslations } from "next-intl/server";
import { Award, Briefcase, Clock, Lock, Mic, TrendingUp, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ImpactAnalyticsClient } from "@/components/impact/ImpactAnalyticsClient";
import { MotionStaggerGroup, MotionStaggerItem } from "@/components/ui/MotionWrap";
import { Badge, Card } from "@/components/ui/Primitives";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { formatInr } from "@/lib/format";

export default async function ImpactDashboardPage() {
  const [session, metrics, t] = await Promise.all([
    getActiveSession(),
    Promise.resolve(demoStore.getImpactMetrics()),
    getTranslations("impactPage"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Badge tone="teal">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">{metrics.disclaimer}</p>
      </div>

      <MotionStaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-[var(--ks-saffron)]">
              <span className="text-xs font-extrabold uppercase">{t("kpiWorkers")}</span>
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">
              {metrics.workersOnboardedTotal.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-[var(--ks-text-secondary)]">{t("kpiWorkersSub")}</p>
          </Card>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-[var(--ks-teal)]">
              <span className="text-xs font-extrabold uppercase">Jobs Completed & Confirmed</span>
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">
              {metrics.jobsCompletedTotal.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-[var(--ks-text-secondary)]">
              Dual-confirmed completions unlocking verified reviews
            </p>
          </Card>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-xs font-extrabold uppercase">{t("kpiUplift")}</span>
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">+{metrics.avgEarningsUpliftPercent}%</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">{t("kpiUpliftSub")}</p>
          </Card>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-[var(--ks-saffron)]">
              <span className="text-xs font-extrabold uppercase">Voice-Created Profiles</span>
              <Mic className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">{metrics.voiceCreatedPercent}%</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">
              Zero-typing Hindi/Marathi/English voice onboarding share
            </p>
          </Card>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-[var(--ks-teal)]">
              <span className="text-xs font-extrabold uppercase">{t("kpiVoice")}</span>
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">{metrics.avgOnboardingSeconds}s</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">{t("kpiVoiceSub")}</p>
          </Card>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-xs font-extrabold uppercase">{t("kpiTrust")}</span>
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">{metrics.avgTrustScore} / 100</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">{t("kpiTrustSub")}</p>
          </Card>
        </MotionStaggerItem>
      </MotionStaggerGroup>

      {/* Visual Trade Wage Charts, Interactive Simulators & Hackathon Pitch Blueprint */}
      <ImpactAnalyticsClient />

      {session ? (
        <Card>
          <h2 className="text-lg font-extrabold">{t("cohortHeading")}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--ks-border)] text-xs uppercase text-[var(--ks-text-secondary)]">
                  <th className="p-2.5">City</th>
                  <th className="p-2.5">Live Workers</th>
                  <th className="p-2.5">Avg Trust Score</th>
                  <th className="p-2.5">Avg Daily Rate</th>
                </tr>
              </thead>
              <tbody>
                {metrics.cityBreakdown.map((row) => (
                  <tr key={row.city} className="border-b border-[var(--ks-border)]">
                    <td className="p-2.5 font-extrabold">{row.city}</td>
                    <td className="p-2.5">{row.workers}</td>
                    <td className="p-2.5 font-bold text-[var(--ks-teal)]">{row.avgTrust}/100</td>
                    <td className="p-2.5 font-bold">{formatInr(row.avgDailyRateInr)}/day</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--ks-teal)]/35">
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <Lock className="h-5 w-5 text-[var(--ks-saffron)]" aria-hidden="true" />
            <span>{t("cohortLocked")}</span>
          </div>
          <Link
            href="/auth?next=/impact"
            className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-teal)] px-4 text-xs font-extrabold text-white"
          >
            {t("cohortCta")}
          </Link>
        </Card>
      )}
    </div>
  );
}
