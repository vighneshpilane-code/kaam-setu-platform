import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JobsWorkspaceClient } from "@/components/jobs/JobsWorkspaceClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function JobsPage() {
  const [session, tHelp] = await Promise.all([
    getActiveSession(),
    getTranslations("help.jobs"),
  ]);
  if (!session) {
    redirect("/auth?next=/jobs");
  }

  const jobs = demoStore.getJobs();
  return (
    <div className="space-y-4">
      <PageHelpBanner
        title={tHelp("title")}
        steps={[tHelp("step1"), tHelp("step2"), tHelp("step3")]}
      />
      <JobsWorkspaceClient
        initialJobs={jobs}
        activeWorkerId={session.workerId}
        sessionRole={session.role}
      />
    </div>
  );
}
