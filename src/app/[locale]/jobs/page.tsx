import { redirect } from "next/navigation";
import { JobsWorkspaceClient } from "@/components/jobs/JobsWorkspaceClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function JobsPage() {
  const session = await getActiveSession();
  if (!session) {
    redirect("/auth?next=/jobs");
  }

  const jobs = demoStore.getJobs();
  return (
    <div className="space-y-4">
      <PageHelpBanner
        title="How the Jobs Board & Fair-Wage Guard Work"
        steps={[
          "Customers describe any repair/construction need in Hindi, Marathi, or English, and let Gemini AI structure the job + budget.",
          "Fair-Wage Guard automatically flags underpaid offers below the indicative city floor.",
          "Workers apply with 1 tap; offline applications queue safely in IndexedDB.",
        ]}
      />
      <JobsWorkspaceClient
        initialJobs={jobs}
        activeWorkerId={session.workerId}
        sessionRole={session.role}
      />
    </div>
  );
}
