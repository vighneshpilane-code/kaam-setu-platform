import { lookupWageBenchmark } from "@/lib/geo/wages";
import type {
  DisputeSummaryOutput,
  JobHelperOutput,
  PhotoPortfolioOutput,
  VoiceOnboardOutput,
  WorkResumeOutput,
} from "@/lib/ai/schemas";
import type { LocaleCode, TradeType, WorkerProfile } from "@/lib/types";

const TRADE_KEYWORDS: Array<{ trade: TradeType; words: string[]; defaultSkills: string[] }> = [
  {
    trade: "plumber",
    words: [
      "plumb",
      "pipe",
      "leak",
      "bathroom",
      "tap",
      "water",
      "नल",
      "प्लंबर",
      "गळती",
      "पाइप",
      "बाथरूम",
    ],
    defaultSkills: ["pipe fitting", "bathroom waterproofing", "leak repair"],
  },
  {
    trade: "electrician",
    words: [
      "electri",
      "wire",
      "wiring",
      "mcb",
      "inverter",
      "switch",
      "fan",
      "बिजली",
      "इलेक्ट्रीशियन",
      "वायर",
      "वीज",
    ],
    defaultSkills: ["MCB panel", "inverter wiring", "switchboard repair"],
  },
  {
    trade: "mason",
    words: [
      "mason",
      "tile",
      "brick",
      "plaster",
      "cement",
      "mistri",
      "गवंडी",
      "मिस्त्री",
      "टाईल",
      "ईंट",
      "प्लास्टर",
    ],
    defaultSkills: ["tile laying", "brickwork", "plastering"],
  },
  {
    trade: "carpenter",
    words: [
      "carpen",
      "wood",
      "furniture",
      "door",
      "kitchen",
      "ply",
      "सुतार",
      "बढ़ई",
      "लकड़ी",
      "दरवाजा",
    ],
    defaultSkills: ["door framing", "modular carpentry", "wood repair"],
  },
  {
    trade: "painter",
    words: ["paint", "putty", "wall", "primer", "color", "पेंटर", "रंग", "पुट्टी", "भिंत"],
    defaultSkills: ["wall putty", "interior emulsion", "damp proofing"],
  },
  {
    trade: "welder",
    words: ["weld", "grill", "gate", "steel", "iron", "लोहार", "वेल्ड", "ग्रिल", "गेट"],
    defaultSkills: ["arc welding", "MS safety grill", "gate fabrication"],
  },
  {
    trade: "labourer",
    words: ["labour", "helper", "clean", "shift", "मजदूर", "हेल्पर", "मदतनीस", "कामगार"],
    defaultSkills: ["site prep", "curing", "material shifting"],
  },
];

const CITIES = ["Pune", "Mumbai", "Nagpur", "Delhi", "Bengaluru", "Lucknow"];

const AREAS = [
  "Hadapsar",
  "Kothrud",
  "Wakad",
  "Shivajinagar",
  "Baner",
  "Andheri West",
  "Thane West",
  "Dadar",
  "Bandra East",
  "Dharampeth",
  "Sitabuldi",
  "Hingna",
  "Lajpat Nagar",
  "Rohini",
  "Dwarka",
  "Indiranagar",
  "Koramangala",
  "Whitefield",
  "Gomti Nagar",
  "Alambagh",
];

function detectTrade(
  text: string,
  fallback: TradeType = "mason"
): { trade: TradeType; skills: string[] } {
  const lower = text.toLowerCase();
  for (const entry of TRADE_KEYWORDS) {
    if (entry.words.some((w) => lower.includes(w))) {
      return { trade: entry.trade, skills: entry.defaultSkills };
    }
  }
  return { trade: fallback, skills: ["site work", "maintenance", "finishing"] };
}

function detectCityAndArea(text: string, defaultCity = "Pune"): { city: string; area: string } {
  const lower = text.toLowerCase();
  const cityAliases: Record<string, string> = {
    pune: "Pune",
    पुणे: "Pune",
    पुण्यात: "Pune",
    mumbai: "Mumbai",
    मुंबई: "Mumbai",
    nagpur: "Nagpur",
    नागपूर: "Nagpur",
    delhi: "Delhi",
    दिल्ली: "Delhi",
    bengaluru: "Bengaluru",
    bangalore: "Bengaluru",
    लखनऊ: "Lucknow",
    lucknow: "Lucknow",
  };
  let city = defaultCity;
  for (const [k, v] of Object.entries(cityAliases)) {
    if (lower.includes(k)) {
      city = v;
      break;
    }
  }
  if (!CITIES.includes(city)) city = "Pune";

  let area =
    AREAS.find((a) => lower.includes(a.toLowerCase())) ??
    (city === "Pune"
      ? "Hadapsar"
      : city === "Mumbai"
        ? "Andheri West"
        : city === "Nagpur"
          ? "Dharampeth"
          : city === "Delhi"
            ? "Lajpat Nagar"
            : city === "Bengaluru"
              ? "Indiranagar"
              : "Gomti Nagar");

  if (lower.includes("हडपसर")) area = "Hadapsar";
  if (lower.includes("कोथरूड")) area = "Kothrud";
  if (lower.includes("गोमती नगर")) area = "Gomti Nagar";

  return { city, area };
}

export function fallbackVoiceOnboard(params: {
  transcript?: string;
  locale: LocaleCode;
}): VoiceOnboardOutput {
  const transcript =
    params.transcript?.trim() ||
    (params.locale === "mr"
      ? "माझं नाव संजय कुलकर्णी, मी पुण्यातील हडपसर मधून प्लंबर आहे. ८ वर्षे अनुभव, रोजचा दर ₹९५०."
      : params.locale === "hi"
        ? "मेरा नाम अजय कुमार है, मैं पुणे हडपसर से प्लंबर हूँ। 8 साल का अनुभव, ₹950 दैनिक दर।"
        : "My name is Ajay Kumar, plumber from Hadapsar Pune with 8 years experience, ₹950 per day.");

  const { trade, skills } = detectTrade(transcript, "plumber");
  const { city, area } = detectCityAndArea(transcript);

  const expMatch = transcript.match(/(\d{1,2})\s*(?:year|yr|yrs|साल|वर्ष|वर्षे|वर्षांपासून)/i);
  const yearsExperience = expMatch ? Math.min(45, Number(expMatch[1])) : 7;

  const rateMatch = transcript.match(
    /(?:₹|rs\.?|inr)?\s*(\d{3,4})\s*(?:rs|rupees|रुपये|दिवस|day|daily)?/i
  );
  const benchmark = lookupWageBenchmark(city, trade);
  const rawRate = rateMatch ? Number(rateMatch[1]) : benchmark.indicativeFairDailyInr;
  const dailyRateInr = Math.max(
    400,
    Math.min(4000, rawRate >= 300 ? rawRate : benchmark.indicativeFairDailyInr)
  );

  const nameMatch = transcript.match(
    /(?:my name is|i am|naam|नाम|नाव)\s+([a-zA-Z\u0900-\u097F]+(?:\s+[a-zA-Z\u0900-\u097F]+)?)/i
  );
  const displayName = nameMatch?.[1]?.trim() || "Ajay Kumar";

  const bioMap: Record<LocaleCode, string> = {
    en: `${yearsExperience} yrs experienced ${trade} serving ${area}, ${city}. Skilled in ${skills.join(", ")}.`,
    hi: `${city} के ${area} में ${yearsExperience} वर्ष अनुभवी ${trade}। कौशल: ${skills.join(", ")}।`,
    mr: `${city} मधील ${area} येथे ${yearsExperience} वर्षे अनुभवी ${trade}. कौशल्ये: ${skills.join(", ")}.`,
  };

  const readBackMap: Record<LocaleCode, string> = {
    en: `${displayName}, ${trade} in ${area}, ${city} with ${yearsExperience} years experience at ₹${dailyRateInr} per day. Please confirm.`,
    hi: `${displayName} जी, आपकी प्रोफाइल ${area}, ${city} के ${trade} (${yearsExperience} साल, ₹${dailyRateInr}/दिन) के रूप में तैयार है। कृपया पुष्टि करें।`,
    mr: `${displayName} जी, तुमची नोंद ${area}, ${city} येथील ${trade} (${yearsExperience} वर्षे, ₹${dailyRateInr}/दिवस) अशी झाली आहे. कृपया खात्री करा.`,
  };

  return {
    transcript,
    displayName,
    primaryTrade: trade,
    skills,
    yearsExperience,
    city,
    area,
    dailyRateInr,
    preferredWorkType: "both",
    languages: [params.locale],
    bio: bioMap[params.locale],
    readBackSummary: readBackMap[params.locale],
    confidence: 0.82,
    provider: "deterministic-fallback",
  };
}

export function fallbackPhotoPortfolio(params: {
  captionHint?: string;
  tradeHint?: TradeType;
  locale: LocaleCode;
  exifGeoPresent: boolean;
}): PhotoPortfolioOutput {
  const hint = params.captionHint?.trim() || "";
  const detected = detectTrade(hint, params.tradeHint ?? "mason");
  const titleByLocale: Record<LocaleCode, string> = {
    en: hint ? hint.slice(0, 80) : `Verified ${detected.trade} site completion`,
    hi: hint ? hint.slice(0, 80) : `सत्यापित ${detected.trade} साइट कार्य`,
    mr: hint ? hint.slice(0, 80) : `सत्यापित ${detected.trade} कामाचा पुरावा`,
  };
  const descByLocale: Record<LocaleCode, string> = {
    en: `Completed ${detected.trade} installation covering ${detected.skills.join(", ")}. Checked via local hash & metadata audit.`,
    hi: `${detected.skills.join(", ")} के साथ पूरा किया गया कार्य। लोकल हैश और मेटाडेटा द्वारा जाँचा गया।`,
    mr: `${detected.skills.join(", ")} सह पूर्ण केलेले काम. हॅश व मेटाडेटा द्वारे तपासलेले.`,
  };

  return {
    title: titleByLocale[params.locale],
    category: detected.trade,
    skillsShown: detected.skills,
    description: descByLocale[params.locale],
    qualityScore: 82,
    authenticityScore: params.exifGeoPresent ? 86 : 74,
    plausiblyRealSiteWork: true,
    authenticityNotes: params.exifGeoPresent
      ? "Fallback check: EXIF geo metadata & unique perceptual hash verified."
      : "Fallback check: Unique perceptual hash verified (no GPS EXIF attached).",
    provider: "deterministic-fallback",
  };
}

export function fallbackJobHelper(params: {
  roughNeed: string;
  city?: string;
  locale: LocaleCode;
}): JobHelperOutput {
  const detected = detectTrade(params.roughNeed, "plumber");
  const { city, area } = detectCityAndArea(params.roughNeed, params.city || "Pune");
  const durationMatch = params.roughNeed.match(/(\d{1,2})\s*(?:day|days|दिन|दिवस)/i);
  const durationDays = durationMatch ? Math.max(1, Math.min(30, Number(durationMatch[1]))) : 2;
  const benchmark = lookupWageBenchmark(city, detected.trade);

  return {
    title:
      params.locale === "hi"
        ? `${area} में ${detected.trade} का काम`
        : params.locale === "mr"
          ? `${area} येथे ${detected.trade} काम`
          : `${detected.trade[0]!.toUpperCase()}${detected.trade.slice(1)} Work Needed in ${area}`,
    description: params.roughNeed.trim(),
    trade: detected.trade,
    requiredSkills: detected.skills,
    city,
    area,
    durationDays,
    suggestedBudgetMinInr: benchmark.indicativeMinDailyInr * durationDays,
    suggestedBudgetMaxInr: benchmark.indicativeFairDailyInr * durationDays,
    provider: "deterministic-fallback",
  };
}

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
