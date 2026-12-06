import { redirect } from "next/navigation";
import { WorkerDashboardClient } from "@/components/dashboards/WorkerDashboardClient";
import { SecurityAuditCenter } from "@/components/security/SecurityAuditCenter";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function WorkerDashboardPage() {
  const session = await getActiveSession();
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
        title="How Your Worker Hub Works"
        steps={[
          "Complete Simulated DigiLocker eKYC (+15 pts) and upload real site work photos to boost your Trust Score.",
          "Share your Ed25519 signed QR card or export your CR80 ID card PDF & multilingual Work Resume PDF.",
          "Monitor job applications and review your live Security & Privacy audit events below.",
        ]}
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
