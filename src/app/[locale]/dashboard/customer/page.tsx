import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CustomerDashboardClient } from "@/components/dashboards/CustomerDashboardClient";
import { SecurityAuditCenter } from "@/components/security/SecurityAuditCenter";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function CustomerDashboardPage() {
  const [session, tHelp] = await Promise.all([
    getActiveSession(),
    getTranslations("help.customerDash"),
  ]);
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
        title={tHelp("title")}
        steps={[tHelp("step1"), tHelp("step2"), tHelp("step3")]}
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
