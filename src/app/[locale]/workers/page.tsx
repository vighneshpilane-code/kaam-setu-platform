import { redirect } from "next/navigation";
import { WorkerDiscoveryClient } from "@/components/workers/WorkerDiscoveryClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { maskPhone } from "@/lib/security/sanitize";
import { TRADES, type TradeType } from "@/lib/types";

export default async function WorkersPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string }>;
}) {
  const [session, sp] = await Promise.all([getActiveSession(), searchParams]);
  if (!session) {
    redirect("/auth?role=customer&next=/workers");
  }

  const initialTrade: TradeType | "all" =
    sp.trade && (TRADES as readonly string[]).includes(sp.trade)
      ? (sp.trade as TradeType)
      : "all";

  const sanitizedWorkers = demoStore.getWorkers().map((w) => {
    const canPhone = demoStore.canViewPhone(w, session);
    return {
      ...w,
      phoneE164: canPhone ? w.phoneE164 : maskPhone(w.phoneE164),
      ekycLast4: session.userId === w.profileId ? w.ekycLast4 : null,
    };
  });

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
      <WorkerDiscoveryClient
        initialWorkers={sanitizedWorkers}
        initialTrade={initialTrade}
      />
    </div>
  );
}
