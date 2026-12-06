import { redirect } from "next/navigation";
import { CustomerDashboardClient } from "@/components/dashboards/CustomerDashboardClient";
import { SecurityAuditCenter } from "@/components/security/SecurityAuditCenter";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function CustomerDashboardPage() {
  const session = await getActiveSession();
  if (!session || session.role !== "customer") {
    redirect("/auth?role=customer&next=/dashboard/customer");
  }

  const jobs = demoStore
    .getJobs()
    .filter((j) => j.customerId === session.userId);
  const notifications = demoStore.getNotificationsForUser(session.userId);

  return (
    <div className="space-y-6">
      <PageHelpBanner
        title="How Your Customer & Contractor Hub Works"
        steps={[
          "Scan a worker's QR card below or verify Worker IDs directly via Ed25519 before inviting them onto your site.",
          "Open any posted job to shortlist applicants, confirm the Fair-Employment Checklist, and unlock worker phone contact.",
          "Confirm job completion before leaving a verified 1–5★ review.",
        ]}
      />
      <CustomerDashboardClient
        customerName={session.displayName}
        jobs={jobs}
        notifications={notifications}
      />
      <SecurityAuditCenter session={session} />
    </div>
  );
}
