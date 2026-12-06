import { notFound } from "next/navigation";
import { JobDetailClient } from "@/components/jobs/JobDetailClient";
import { rankWorkersSmartMatch } from "@/lib/ai/services";
import { demoStore } from "@/lib/demo/store";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = demoStore.getJobById(id);
  if (!job) notFound();

  const [applications, matches] = await Promise.all([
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
  ]);

  return (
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
  );
}
