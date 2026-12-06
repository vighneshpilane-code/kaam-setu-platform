import { CustomerDashboardClient } from "@/components/dashboards/CustomerDashboardClient";
import { getActiveSession } from "@/lib/auth/session";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { demoStore } from "@/lib/demo/store";

export default async function CustomerDashboardPage() {
  const session = await getActiveSession();
  const customerId =
    session?.role === "customer" ? session.userId : SEED_CUSTOMERS[0]!.id;
  const customerName =
    session?.role === "customer" ? session.displayName : SEED_CUSTOMERS[0]!.name;

  const jobs = demoStore.getJobs();
  const notifications = demoStore.getNotificationsForUser(customerId);

  return (
    <CustomerDashboardClient
      customerName={customerName}
      jobs={jobs}
      notifications={notifications}
    />
  );
}
