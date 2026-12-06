import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { WorkerDiscoveryClient } from "@/components/workers/WorkerDiscoveryClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { sanitizeWorkerForViewer } from "@/lib/security/sanitize";
import { TRADES, type TradeType } from "@/lib/types";

export default async function WorkersPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string }>;
}) {
  const [session, sp, tHelp] = await Promise.all([
    getActiveSession(),
    searchParams,
    getTranslations("help.workers"),
  ]);
  if (!session) {
    redirect("/auth?role=customer&next=/workers");
  }

  const initialTrade: TradeType | "all" =
    sp.trade && (TRADES as readonly string[]).includes(sp.trade)
      ? (sp.trade as TradeType)
      : "all";

  const sanitizedWorkers = demoStore
    .getWorkers()
    .map((w) => sanitizeWorkerForViewer(w, session, demoStore.canViewPhone(w, session)));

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
        title={tHelp("title")}
        steps={[tHelp("step1"), tHelp("step2"), tHelp("step3")]}
      />
      <WorkerDiscoveryClient
        initialWorkers={sanitizedWorkers}
        initialTrade={initialTrade}
      />
    </div>
  );
}
