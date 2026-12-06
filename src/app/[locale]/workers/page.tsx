import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { WorkerDiscoveryClient } from "@/components/workers/WorkerDiscoveryClient";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";
import { maskPhone } from "@/lib/security/sanitize";

export default async function WorkersPage() {
  const [session, tHelp] = await Promise.all([
    getActiveSession(),
    getTranslations("help.workers"),
  ]);
  if (!session) {
    redirect("/auth?role=customer&next=/workers");
  }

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
        title={tHelp("title")}
        steps={[tHelp("step1"), tHelp("step2"), tHelp("step3")]}
      />
      <WorkerDiscoveryClient initialWorkers={sanitizedWorkers} />
    </div>
  );
}
