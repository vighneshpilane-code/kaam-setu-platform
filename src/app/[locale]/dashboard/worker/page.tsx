import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { WorkerDashboardClient } from "@/components/dashboards/WorkerDashboardClient";
import { SecurityAuditCenter } from "@/components/security/SecurityAuditCenter";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function WorkerDashboardPage() {
  const [session, tHelp] = await Promise.all([
    getActiveSession(),
    getTranslations("help.workerDash"),
  ]);
  if (!session || session.role !== "worker") {
    redirect("/auth?role=worker&next=/dashboard/worker");
  }

  const worker =
    (session.workerId && demoStore.getWorkerByIdOrCode(session.workerId)) ||
    demoStore.getWorkers().find((w) => w.profileId === session.userId);

  if (!worker) {
    redirect("/onboarding");
  }

  const applications = demoStore.getApplicationsForWorker(worker.id);
  const notifications = demoStore.getNotificationsForUser(worker.profileId);

  return (
    <div className="space-y-6">
      <PageHelpBanner
        title={tHelp("title")}
        steps={[tHelp("step1"), tHelp("step2"), tHelp("step3")]}
      />
      <WorkerDashboardClient
        initialWorker={worker}
        applications={applications}
        notifications={notifications}
      />
      <SecurityAuditCenter session={session} />
    </div>
  );
}
