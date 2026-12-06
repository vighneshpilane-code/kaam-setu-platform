import { WorkerDashboardClient } from "@/components/dashboards/WorkerDashboardClient";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function WorkerDashboardPage() {
  const session = await getActiveSession();
  const worker =
    (session?.workerId && demoStore.getWorkerByIdOrCode(session.workerId)) ||
    demoStore.getWorkers()[0]!;

  const applications = demoStore.getApplicationsForWorker(worker.id);
  const notifications = demoStore.getNotificationsForUser(worker.profileId);

  return (
    <WorkerDashboardClient
      initialWorker={worker}
      applications={applications}
      notifications={notifications}
    />
  );
}
