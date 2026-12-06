import { redirect } from "next/navigation";
import { VoiceOnboardFlow } from "@/components/onboarding/VoiceOnboardFlow";
import { PageHelpBanner } from "@/components/ui/PageHelpBanner";
import { getActiveSession } from "@/lib/auth/session";

export default async function OnboardingPage() {
  const session = await getActiveSession();
  if (!session || session.role !== "worker") {
    redirect("/auth?role=worker&next=/onboarding");
  }

  return (
    <div className="space-y-4">
      <PageHelpBanner
        title="How 60-Second Voice Onboarding Works"
        steps={[
          "Tap 'Tap to Speak' (or 'Try Sample Voice') and speak your name, trade, area, years of experience, and daily wage.",
          "Gemini AI extracts structured details and reads them back aloud so low-literacy users can verify without typing.",
          "Click 'Confirm & Create Work Passport' to mint your unique KS-XX-XXX-###### ID and Ed25519 QR credential.",
        ]}
      />
      <VoiceOnboardFlow />
    </div>
  );
}
