import type { DisputeSummaryOutput, WorkResumeOutput } from "@/lib/ai/schemas";
import type { LocaleCode, WorkerProfile } from "@/lib/types";

export function fallbackDisputeSummary(params: {
  jobTitle: string;
  jobDescription: string;
  rateInr: number;
  durationDays: number;
  locale: LocaleCode;
}): DisputeSummaryOutput {
  const total = params.rateInr * Math.max(1, params.durationDays);
  if (params.locale === "hi") {
    return {
      plainTitle: `${params.jobTitle} — स्पष्ट कार्य समझौता`,
      scopeBullets: [
        `कार्य विवरण: ${params.jobDescription.slice(0, 140)}`,
        `अवधि: ${params.durationDays} दिन, कार्य पूरा होने पर दोनों पक्षों द्वारा पुष्टि।`,
      ],
      paymentSchedule: `कुल अनुमानित भुगतान ₹${total} (₹${params.rateInr}/दिन × ${params.durationDays} दिन) UPI या नकद द्वारा।`,
      toolsAndMaterials: "कारीगर मानक औज़ार लाएंगे; सामग्री ग्राहक द्वारा उपलब्ध कराई जाएगी।",
      cancellationAndSafety: "सुरक्षित कार्यस्थल, पीने का पानी, और रद्द करने से पहले 24 घंटे की सूचना आवश्यक।",
      language: "hi",
      generatedBy: "deterministic-fallback",
    };
  }
  if (params.locale === "mr") {
    return {
      plainTitle: `${params.jobTitle} — स्पष्ट काम करार`,
      scopeBullets: [
        `कामाचा तपशील: ${params.jobDescription.slice(0, 140)}`,
        `कालावधी: ${params.durationDays} दिवस, काम पूर्ण झाल्यावर दोन्ही बाजूंनी खात्री.`,
      ],
      paymentSchedule: `एकूण मोबदला ₹${total} (₹${params.rateInr}/दिवस × ${params.durationDays} दिवस) UPI किंवा रोख स्वरूपात.`,
      toolsAndMaterials: "कामगार स्वतःची मानक साधने आणतील; साहित्य ग्राहक पुरवतील.",
      cancellationAndSafety: "सुरक्षित कामाचे ठिकाण व रद्द करण्यापूर्वी २४ तासांची पूर्वसूचना आवश्यक.",
      language: "mr",
      generatedBy: "deterministic-fallback",
    };
  }
  return {
    plainTitle: `${params.jobTitle} — Plain-Language Terms`,
    scopeBullets: [
      `Scope: ${params.jobDescription.slice(0, 140)}`,
      `Duration: ${params.durationDays} day(s) with dual completion confirmation before review.`,
    ],
    paymentSchedule: `Agreed pay: ₹${params.rateInr}/day × ${params.durationDays} day(s) = ₹${total} via UPI or cash.`,
    toolsAndMaterials: "Worker brings standard trade tools; site materials provided by customer.",
    cancellationAndSafety:
      "Safe workspace, drinking water access, and 24-hour cancellation notice.",
    language: "en",
    generatedBy: "deterministic-fallback",
  };
}

export function fallbackWorkResume(worker: WorkerProfile, locale: LocaleCode): WorkResumeOutput {
  if (locale === "hi") {
    return {
      headline: `${worker.displayName} — सत्यापित ${worker.primaryTrade} (${worker.city})`,
      summaryParagraph: `${worker.yearsExperience} वर्षों के अनुभव और ${worker.trustScore}/100 ट्रस्ट स्कोर के साथ ${worker.area}, ${worker.city} में कार्यरत। ${worker.completedJobsCount} सत्यापित काम पूरे किए।`,
      verifiedHighlights: [
        `पहचान ID: ${worker.workerCode} (${worker.kycVerified ? "eKYC सत्यापित" : "फोन सत्यापित"})`,
        `${worker.completedJobsCount} पूर्ण काम · ${worker.avgRating.toFixed(1)}★ औसत रेटिंग`,
        `दैनिक दर: ₹${worker.dailyRateInr}/दिन · प्रतिक्रिया दर ${worker.responseRate}%`,
      ],
      skillMatrix: worker.skills,
      trustStatement: `KAAM-SETU पारदर्शी ट्रस्ट स्कोर ${worker.trustScore}/100 (Ed25519 QR द्वारा प्रमाणित)।`,
      language: "hi",
      generatedBy: "deterministic-fallback",
    };
  }
  if (locale === "mr") {
    return {
      headline: `${worker.displayName} — सत्यापित ${worker.primaryTrade} (${worker.city})`,
      summaryParagraph: `${worker.area}, ${worker.city} येथे ${worker.yearsExperience} वर्षांचा अनुभव आणि ${worker.trustScore}/100 ट्रस्ट स्कोर. ${worker.completedJobsCount} सत्यापित कामे पूर्ण.`,
      verifiedHighlights: [
        `ओळख क्रमांक: ${worker.workerCode} (${worker.kycVerified ? "eKYC सत्यापित" : "फोन सत्यापित"})`,
        `${worker.completedJobsCount} पूर्ण कामे · ${worker.avgRating.toFixed(1)}★ सरासरी रेटिंग`,
        `दैनिक दर: ₹${worker.dailyRateInr}/दिवस · प्रतिसाद दर ${worker.responseRate}%`,
      ],
      skillMatrix: worker.skills,
      trustStatement: `KAAM-SETU पारदर्शक ट्रस्ट स्कोर ${worker.trustScore}/100 (Ed25519 QR द्वारे प्रमाणित).`,
      language: "mr",
      generatedBy: "deterministic-fallback",
    };
  }
  return {
    headline: `${worker.displayName} — Verified ${worker.primaryTrade} (${worker.city})`,
    summaryParagraph: `Skilled ${worker.primaryTrade} with ${worker.yearsExperience} years of field experience in ${worker.area}, ${worker.city}. Holds ${worker.completedJobsCount} confirmed completions and a ${worker.trustScore}/100 transparent Trust Score.`,
    verifiedHighlights: [
      `Passport ID: ${worker.workerCode} (${worker.kycVerified ? "eKYC Verified" : "Phone Verified"})`,
      `${worker.completedJobsCount} confirmed jobs · ${worker.avgRating.toFixed(1)}★ verified rating`,
      `Indicative rate: ₹${worker.dailyRateInr}/day · ${worker.responseRate}% response rate`,
    ],
    skillMatrix: worker.skills,
    trustStatement: `Cryptographically signed Ed25519 Work Passport (${worker.trustScore}/100 Trust Score).`,
    language: "en",
    generatedBy: "deterministic-fallback",
  };
}
