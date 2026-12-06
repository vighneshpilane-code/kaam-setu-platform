import type { LocaleCode } from "@/lib/types";

export const PROMPT_VERSIONS = {
  voiceOnboard: "v1.2.0",
  photoPortfolio: "v1.1.0",
  jobHelper: "v1.1.0",
  disputeSummary: "v1.0.0",
  workResume: "v1.0.0",
  matchExplain: "v1.0.0",
} as const;

const LOCALE_NAME: Record<LocaleCode, string> = {
  en: "English (simple, clear Indian English)",
  hi: "Hindi (Devanagari script, warm respectful everyday Hindi)",
  mr: "Marathi (Devanagari script, respectful everyday Marathi)",
};

export function buildVoiceOnboardPrompt(locale: LocaleCode, transcriptHint?: string): string {
  return `You are KAAM-SETU AI Assistant onboarding an Indian blue-collar / informal skilled worker in under 60 seconds.
Output ONLY valid JSON matching the requested schema.
Target output language for "bio" and "readBackSummary": ${LOCALE_NAME[locale]}.

Allowed primaryTrade values: mason, carpenter, electrician, plumber, painter, welder, labourer.
Allowed preferredWorkType values: daily_wage, contract, both.
Allowed languages items: en, hi, mr.

Few-shot examples (Hindi & Marathi):
Example 1 (Hindi input):
"मेरा नाम सुरेश यादव है, मैं लखनऊ के गोमती नगर से हूँ। 8 साल से बिजली का काम करता हूँ, MCB और इन्वर्टर वायरिंग आती है, रोज़ का 850 रुपये लेता हूँ।"
-> {
  "transcript": "मेरा नाम सुरेश यादव है, मैं लखनऊ के गोमती नगर से हूँ। 8 साल से बिजली का काम करता हूँ, MCB और इन्वर्टर वायरिंग आती है, रोज़ का 850 रुपये लेता हूँ।",
  "displayName": "Suresh Yadav",
  "primaryTrade": "electrician",
  "skills": ["MCB panel", "inverter wiring", "house wiring"],
  "yearsExperience": 8,
  "city": "Lucknow",
  "area": "Gomti Nagar",
  "dailyRateInr": 850,
  "preferredWorkType": "daily_wage",
  "languages": ["hi"],
  "bio": "लखनऊ के गोमती नगर में 8 साल के अनुभव वाले भरोसेमंद इलेक्ट्रीशियन, MCB पैनल और इन्वर्टर वायरिंग के विशेषज्ञ।",
  "readBackSummary": "सुरेश यादव जी, आप लखनऊ गोमती नगर के इलेक्ट्रीशियन हैं, 8 साल अनुभव और ₹850 दैनिक दर। क्या यह जानकारी सही है?",
  "confidence": 0.94
}

Example 2 (Marathi input):
"माझं नाव विठ्ठल मोरे, मी पुण्यात कोथरूडमध्ये राहतो. १२ वर्षांपासून गवंडी काम आणि टाईल्स बसवतो. दिवसाला ११०० रुपये मजुरी घेतो."
-> {
  "transcript": "माझं नाव विठ्ठल मोरे, मी पुण्यात कोथरूडमध्ये राहतो. १२ वर्षांपासून गवंडी काम आणि टाईल्स बसवतो. दिवसाला ११०० रुपये मजुरी घेतो.",
  "displayName": "Vitthal More",
  "primaryTrade": "mason",
  "skills": ["tile laying", "brickwork", "plastering"],
  "yearsExperience": 12,
  "city": "Pune",
  "area": "Kothrud",
  "dailyRateInr": 1100,
  "preferredWorkType": "both",
  "languages": ["mr"],
  "bio": "पुण्यातील कोथरूड येथील १२ वर्षांचा अनुभव असलेले कुशल गवंडी, टाईल्स बसवणे आणि प्लास्टर कामाचे तज्ज्ञ.",
  "readBackSummary": "विठ्ठल मोरे जी, तुमची नोंद पुणे कोथरूड येथील गवंडी म्हणून १२ वर्षे अनुभव आणि ₹११०० दर अशी झाली आहे. कृपया तपासा.",
  "confidence": 0.95
}

${transcriptHint ? `User spoken/typed transcript hint: "${transcriptHint}"` : "Transcribe the attached audio accurately first, then extract fields."}`;
}

export function buildPhotoPortfolioPrompt(params: {
  locale: LocaleCode;
  captionHint?: string;
  tradeHint?: string;
  exifGeoPresent: boolean;
}): string {
  return `You are a construction & skilled-trades verification expert for KAAM-SETU India.
Inspect the uploaded work photo and optional note. Return ONLY JSON matching the schema.
Output title, description, and authenticityNotes in ${LOCALE_NAME[params.locale]}.
Evaluate:
1. Title & trade category (mason, carpenter, electrician, plumber, painter, welder, labourer).
2. Specific visible skills shown (2-5 tags).
3. Workmanship qualityScore (0-100).
4. Authenticity check: Is this plausibly real on-site trade work (not a watermarked stock graphic, meme, or blank screenshot)? Return plausiblyRealSiteWork (boolean) and authenticityScore (0-100).
EXIF GPS present: ${params.exifGeoPresent ? "yes" : "no"}.
${params.tradeHint ? `Worker primary trade hint: ${params.tradeHint}.` : ""}
${params.captionHint ? `Worker caption hint: "${params.captionHint}".` : ""}`;
}

export function buildJobHelperPrompt(locale: LocaleCode, roughNeed: string, city?: string): string {
  return `You help Indian homeowners and site contractors convert rough repair/construction needs (in Hindi, Marathi, Hinglish, or English) into a structured fair-wage job posting.
Output title and description in ${LOCALE_NAME[locale]}.
Infer trade (mason, carpenter, electrician, plumber, painter, welder, labourer), requiredSkills, city (default ${city || "Pune"}), area, realistic durationDays, and fair Indian daily-wage total budget range in INR.
Rough customer need: "${roughNeed}"`;
}

export function buildDisputeSummaryPrompt(locale: LocaleCode): string {
  return `You draft clear, fair, plain-language work agreements for Indian informal workers and customers so neither party faces payment or scope disputes.
Write ALL fields in ${LOCALE_NAME[locale]} using short, easy-to-read sentences.`;
}

export function buildWorkResumePrompt(locale: LocaleCode): string {
  return `You write concise, dignified, credential-backed Work Resumes for Indian skilled workers.
Write ALL fields in ${LOCALE_NAME[locale]}. Highlight verified jobs, Trust Score transparency, and practical site skills without exaggerations.`;
}
