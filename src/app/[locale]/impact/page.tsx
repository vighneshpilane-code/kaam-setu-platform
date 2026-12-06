import { Award, Briefcase, Clock, Lock, Mic, TrendingUp, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MotionStaggerGroup, MotionStaggerItem } from "@/components/ui/MotionWrap";
import { Badge, Card } from "@/components/ui/Primitives";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { formatInr } from "@/lib/format";

export default async function ImpactDashboardPage() {
  const [session, metrics] = await Promise.all([
    getActiveSession(),
    Promise.resolve(demoStore.getImpactMetrics()),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Badge tone="teal">Seeded Pilot Cohort + Live Interactive Telemetry</Badge>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
          KAAM-SETU Measurable Social & Economic Impact
        </h1>
        <p className="mt-1 text-sm text-[var(--ks-text-secondary)]">{metrics.disclaimer}</p>
      </div>

      <MotionStaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-[var(--ks-saffron)]">
              <span className="text-xs font-extrabold uppercase">Workers Onboarded</span>
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">
              {metrics.workersOnboardedTotal.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-[var(--ks-text-secondary)]">
              Verified digital Work Passports across 6 Indian cities
            </p>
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
              <span className="text-xs font-extrabold uppercase">Avg Earnings Uplift</span>
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">+{metrics.avgEarningsUpliftPercent}%</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">
              Driven by Fair-Wage Guard & transparent portfolio credibility
            </p>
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
              <span className="text-xs font-extrabold uppercase">Avg Voice Onboarding Time</span>
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">{metrics.avgOnboardingSeconds}s</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">
              Well under our 60-second low-literacy accessibility target
            </p>
          </Card>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <Card>
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-xs font-extrabold uppercase">Average Trust Score</span>
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold">{metrics.avgTrustScore} / 100</p>
            <p className="text-xs text-[var(--ks-text-secondary)]">
              Open 6-component scoring with zero black-box weights
            </p>
          </Card>
        </MotionStaggerItem>
      </MotionStaggerGroup>

      {session ? (
        <Card>
          <h2 className="text-lg font-extrabold">City-Wise Live Worker Cohort Breakdown</h2>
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
            <span>City-wise cohort & rate analytics are hidden until sign-in.</span>
          </div>
          <Link
            href="/auth?next=/impact"
            className="ks-touch-target inline-flex items-center rounded-xl bg-[var(--ks-teal)] px-4 text-xs font-extrabold text-white"
          >
            Sign In to View Analytics
          </Link>
        </Card>
      )}
    </div>
  );
}
