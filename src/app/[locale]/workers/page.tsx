import { WorkerDiscoveryClient } from "@/components/workers/WorkerDiscoveryClient";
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
      <WorkerDiscoveryClient initialWorkers={workers} />
    </div>
  );
}
