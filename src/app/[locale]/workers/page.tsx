import { WorkerDiscoveryClient } from "@/components/workers/WorkerDiscoveryClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { demoStore } from "@/lib/demo/store";

export default async function WorkersPage() {
  const workers = demoStore.getWorkers();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Discover Verified Skilled Workers</h1>
        <p className="text-sm text-[var(--ks-text-secondary)]">
          Filter by trade, skills, distance, experience, availability, rating & Trust Score — or
          compare up to 3 passports side by side.
        </p>
      </div>
      <PageHelpBanner
        title="How Customers Find & Compare Workers Safely"
        steps={[
          "Type a natural query like 'someone who fixes bathroom leaks near Hadapsar' and click Smart Match for Top-5 AI ranking with distance & trust weights.",
          "Switch between List and OpenStreetMap Map views, or tick up to 3 workers to compare Trust Score, rates, and verified jobs side by side.",
          "Click 'QR Lite' or 'Passport' to inspect before/after proof; phone numbers remain hidden until a hire is confirmed.",
        ]}
      />
      <WorkerDiscoveryClient initialWorkers={workers} />
    </div>
  );
}
