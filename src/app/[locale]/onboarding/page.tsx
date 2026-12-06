import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { VoiceOnboardFlow } from "@/components/onboarding/VoiceOnboardFlow";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";

export default async function OnboardingPage() {
  const [session, tHelp] = await Promise.all([
    getActiveSession(),
    getTranslations("help.onboarding"),
  ]);
  if (!session || session.role !== "worker") {
    redirect("/auth?role=worker&next=/onboarding");
  }

  return (
    <div className="space-y-4">
      <PageHelpBanner
        title={tHelp("title")}
        steps={[tHelp("step1"), tHelp("step2"), tHelp("step3")]}
      />
      <VoiceOnboardFlow
        sessionPhone={session.phoneE164}
        sessionEmail={session.email}
        sessionName={session.displayName}
      />
    </div>
  );
}
