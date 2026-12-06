import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { JobDetailClient } from "@/components/jobs/JobDetailClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { rankWorkersSmartMatch } from "@/lib/ai/services";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = demoStore.getJobById(id);
  if (!job) notFound();

  const [applications, matches, session] = await Promise.all([
    demoStore.getApplicationsForJob(job.id),
    rankWorkersSmartMatch({
      query: `${job.title} ${job.description} ${job.area} ${job.city}`,
      workers: demoStore.getWorkers(),
      tradeFilter: job.trade,
      refLat: job.lat,
      refLng: job.lng,
      maxDistanceKm: 60,
      limit: 5,
    }),
    getActiveSession(),
  ]);

  const isOwningCustomer = Boolean(
    session?.role === "customer" && session.userId === job.customerId
  );

  return (
    <div className="space-y-4">
      <PageHelpBanner
        title="How Hiring, Checklist & Confirmed Reviews Work"
        steps={[
          "Only the customer who posted this job can shortlist, hire, confirm completion, and leave a review (Zero-IDOR protection).",
          "Hiring requires confirming the Fair-Employment Checklist, which generates bilingual Dispute-Safe Terms and unlocks the worker's phone.",
          "Reviews can only be submitted after job completion is confirmed, updating the worker's Trust Score transparently.",
        ]}
      />

      {!isOwningCustomer && (
        <aside className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-bold text-amber-950">
          <span>
            Viewing in read-only mode. Sign in as the owning customer to shortlist, hire, or confirm
            completion on this job.
          </span>
          <Link
            href={`/auth?role=customer&next=/jobs/${job.id}`}
            className="rounded-xl bg-[var(--ks-teal)] px-3.5 py-2 text-white"
          >
            Customer OTP Sign In
          </Link>
        </aside>
      )}

      <JobDetailClient
        job={job}
        initialApplications={applications}
        initialMatches={matches.map((m) => ({
          worker: {
            id: m.worker.id,
            workerCode: m.worker.workerCode,
            displayName: m.worker.displayName,
            primaryTrade: m.worker.primaryTrade,
            trustScore: m.worker.trustScore,
            dailyRateInr: m.worker.dailyRateInr,
            area: m.worker.area,
          },
          totalScore: m.totalScore,
          whyMatch: m.whyMatch,
        }))}
      />
    </div>
  );
}
