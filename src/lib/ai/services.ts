import {
  cosineSimilarity,
  deterministicTextEmbedding,
  executeFairWageToolCall,
  FAIR_WAGE_TOOL_DECLARATION,
  getCachedTextEmbedding,
  getFlashModel,
  getGeminiClient,
  getProModel,
  withTimeoutAndRetry,
} from "@/lib/ai/client";
import {
  fallbackDisputeSummary,
  fallbackJobHelper,
  fallbackPhotoPortfolio,
  fallbackVoiceOnboard,
  fallbackWorkResume,
} from "@/lib/ai/fallbacks";
import {
  buildDisputeSummaryPrompt,
  buildJobHelperPrompt,
  buildPhotoPortfolioPrompt,
  buildVoiceOnboardPrompt,
  buildWorkResumePrompt,
} from "@/lib/ai/prompts";
import {
  disputeSummaryOutputSchema,
  jobHelperOutputSchema,
  photoPortfolioOutputSchema,
  voiceOnboardOutputSchema,
  workResumeOutputSchema,
  type DisputeSummaryOutput,
  type JobHelperOutput,
  type PhotoPortfolioOutput,
  type VoiceOnboardOutput,
  type WorkResumeOutput,
} from "@/lib/ai/schemas";
import { haversineDistanceKm, resolveCoordinates } from "@/lib/geo/distance";
import { evaluateFairWage } from "@/lib/geo/wages";
import { sanitizeAiUntrustedText } from "@/lib/security/upload";
import type { LocaleCode, TradeType, WorkerProfile } from "@/lib/types";

function extractJsonText(raw: string | undefined): unknown {
  if (!raw) throw new Error("Empty model response");
  const clean = raw
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(clean);
}

/**
 * AI Feature 1: Voice Onboarding (audio/webm or transcript -> structured Worker JSON).
 */
export async function runVoiceOnboardingAI(params: {
  audioBase64?: string;
  mimeType?: string;
  transcript?: string;
  locale: LocaleCode;
}): Promise<VoiceOnboardOutput> {
  const cleanTranscript = params.transcript
    ? sanitizeAiUntrustedText(params.transcript, 900)
    : undefined;
  const ai = getGeminiClient();
  if (!ai) {
    return fallbackVoiceOnboard({ transcript: cleanTranscript, locale: params.locale });
  }

  try {
    const prompt = buildVoiceOnboardPrompt(params.locale, cleanTranscript);
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      { text: prompt },
    ];

    if (params.audioBase64 && params.mimeType) {
      parts.push({
        inlineData: {
          mimeType: params.mimeType,
          data: params.audioBase64,
        },
      });
    }

    const res = await withTimeoutAndRetry(
      () =>
        ai.models.generateContent({
          model: getFlashModel(),
          contents: [{ role: "user", parts }],
          config: {
            temperature: 0.15,
            responseMimeType: "application/json",
          },
        }),
      { timeoutMs: 14000, retries: 1 }
    );

    const parsed = voiceOnboardOutputSchema.parse(extractJsonText(res.text));
    return { ...parsed, provider: "gemini-flash" };
  } catch {
    return fallbackVoiceOnboard({ transcript: params.transcript, locale: params.locale });
  }
}

/**
 * AI Feature 2 & 3: Photo-to-Portfolio + Authenticity Plausibility Scoring.
 */
export async function runPhotoPortfolioAI(params: {
  imageBase64?: string;
  mimeType?: string;
  captionHint?: string;
  tradeHint?: TradeType;
  locale: LocaleCode;
  exifGeoPresent: boolean;
}): Promise<PhotoPortfolioOutput> {
  const safeCaption = params.captionHint
    ? sanitizeAiUntrustedText(params.captionHint, 260)
    : undefined;
  const ai = getGeminiClient();
  if (!ai || !params.imageBase64) {
    return fallbackPhotoPortfolio({ ...params, captionHint: safeCaption });
  }

  try {
    const prompt = buildPhotoPortfolioPrompt({ ...params, captionHint: safeCaption });
    const res = await withTimeoutAndRetry(
      () =>
        ai.models.generateContent({
          model: getFlashModel(),
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: params.mimeType || "image/webp",
                    data: params.imageBase64!,
                  },
                },
              ],
            },
          ],
          config: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      { timeoutMs: 15000, retries: 1 }
    );

    const parsed = photoPortfolioOutputSchema.parse(extractJsonText(res.text));
    return { ...parsed, provider: "gemini-flash-vision" };
  } catch {
    return fallbackPhotoPortfolio(params);
  }
}

/**
 * AI Feature 4: Hybrid Smart Matching (Semantic Embedding + Distance + Availability + Trust + Rating).
 */
export interface WorkerMatchResult {
  worker: WorkerProfile;
  distanceKm: number;
  totalScore: number;
  breakdown: {
    semanticPct: number;
    distancePct: number;
    availabilityPct: number;
    trustPct: number;
    ratingPct: number;
  };
  whyMatch: string;
}

export async function rankWorkersSmartMatch(params: {
  query: string;
  workers: WorkerProfile[];
  tradeFilter?: TradeType | "all";
  refLat?: number;
  refLng?: number;
  maxDistanceKm?: number;
  limit?: number;
}): Promise<WorkerMatchResult[]> {
  const maxDistanceKm = params.maxDistanceKm ?? 45;
  const limit = params.limit ?? 5;
  const queryText = params.query.trim();

  // Detect area/city coordinates from natural language query if refLat/refLng omitted
  let refCoords =
    params.refLat !== undefined && params.refLng !== undefined
      ? { lat: params.refLat, lng: params.refLng }
      : resolveCoordinates("Pune");

  if (params.refLat === undefined && queryText) {
    const areas = [
      "Hadapsar",
      "Kothrud",
      "Wakad",
      "Andheri West",
      "Thane West",
      "Indiranagar",
      "Koramangala",
      "Whitefield",
      "Lajpat Nagar",
      "Rohini",
      "Dharampeth",
      "Gomti Nagar",
    ];
    const matchedArea = areas.find((a) => queryText.toLowerCase().includes(a.toLowerCase()));
    const cities = ["Pune", "Mumbai", "Nagpur", "Delhi", "Bengaluru", "Lucknow"];
    const matchedCity = cities.find((c) => queryText.toLowerCase().includes(c.toLowerCase()));
    if (matchedArea || matchedCity) {
      refCoords = resolveCoordinates(matchedCity || "Pune", matchedArea);
    }
  }

  const queryVec = queryText ? await getCachedTextEmbedding(queryText) : null;
  const useSameDimFallback = queryVec ? queryVec.length === 64 : true;

  const filtered = params.workers.filter((w) =>
    params.tradeFilter && params.tradeFilter !== "all"
      ? w.primaryTrade === params.tradeFilter
      : true
  );

  const scored: WorkerMatchResult[] = await Promise.all(
    filtered.map(async (worker) => {
      const distanceKm = haversineDistanceKm(refCoords, { lat: worker.lat, lng: worker.lng });
      const profileDoc = `${worker.primaryTrade} ${worker.skills.join(" ")} ${worker.area} ${worker.city} ${worker.bio}`;

      let semanticSim = 0.65;
      if (queryText && queryVec) {
        const workerVec = useSameDimFallback
          ? deterministicTextEmbedding(profileDoc)
          : await getCachedTextEmbedding(profileDoc);
        semanticSim =
          workerVec.length === queryVec.length
            ? cosineSimilarity(queryVec, workerVec)
            : cosineSimilarity(
                deterministicTextEmbedding(queryText),
                deterministicTextEmbedding(profileDoc)
              );
      }

      const distanceFactor = Math.max(0, 1 - distanceKm / Math.max(1, maxDistanceKm));
      const availabilityFactor =
        worker.availability === "available" ? 1 : worker.availability === "busy" ? 0.45 : 0.1;
      const trustFactor = worker.trustScore / 100;
      const ratingFactor = worker.avgRating / 5;

      const total =
        0.35 * semanticSim +
        0.25 * distanceFactor +
        0.15 * availabilityFactor +
        0.15 * trustFactor +
        0.1 * ratingFactor;

      const matchedSkill = worker.skills.find((s) =>
        queryText.toLowerCase().includes(s.toLowerCase().split(" ")[0] ?? s.toLowerCase())
      );

      const whyMatch = [
        `${distanceKm < 100 ? `${distanceKm.toFixed(1)} km away` : `${worker.area}, ${worker.city}`}`,
        matchedSkill
          ? `skill match (${matchedSkill})`
          : `${worker.yearsExperience} yrs ${worker.primaryTrade}`,
        `Trust ${worker.trustScore}/100`,
        worker.availability === "available" ? "available now" : worker.availability,
      ].join(" · ");

      return {
        worker,
        distanceKm,
        totalScore: Math.round(total * 1000) / 10,
        breakdown: {
          semanticPct: Math.round(semanticSim * 100),
          distancePct: Math.round(distanceFactor * 100),
          availabilityPct: Math.round(availabilityFactor * 100),
          trustPct: worker.trustScore,
          ratingPct: Math.round(ratingFactor * 100),
        },
        whyMatch,
      };
    })
  );

  scored.sort((a, b) => b.totalScore - a.totalScore);
  return scored.slice(0, limit);
}

/**
 * AI Feature 5 & 6: Job-Post Helper with Gemini Function Calling + Fair-Wage Guard.
 */
export async function runJobHelperAI(params: {
  roughNeed: string;
  city?: string;
  locale: LocaleCode;
}): Promise<{ job: JobHelperOutput; fairWage: ReturnType<typeof evaluateFairWage> }> {
  const safeNeed = sanitizeAiUntrustedText(params.roughNeed, 600);
  const ai = getGeminiClient();
  let result: JobHelperOutput;

  if (!ai) {
    result = fallbackJobHelper({ ...params, roughNeed: safeNeed });
  } else {
    try {
      const prompt = buildJobHelperPrompt(params.locale, safeNeed, params.city);
      const first = await withTimeoutAndRetry(
        () =>
          ai.models.generateContent({
            model: getFlashModel(),
            contents: prompt,
            config: {
              temperature: 0.2,
              tools: [{ functionDeclarations: [FAIR_WAGE_TOOL_DECLARATION] }],
              responseMimeType: "application/json",
            },
          }),
        { timeoutMs: 12000, retries: 1 }
      );

      if (first.functionCalls && first.functionCalls.length > 0) {
        const call = first.functionCalls[0]!;
        const toolResult = executeFairWageToolCall((call.args ?? {}) as Record<string, unknown>);
        const follow = await withTimeoutAndRetry(
          () =>
            ai.models.generateContent({
              model: getFlashModel(),
              contents: `${prompt}\nFair wage reference band: ${JSON.stringify(toolResult)}. Return final JSON.`,
              config: { temperature: 0.15, responseMimeType: "application/json" },
            }),
          { timeoutMs: 10000, retries: 0 }
        );
        const parsed = jobHelperOutputSchema.parse(extractJsonText(follow.text));
        result = { ...parsed, provider: "gemini-flash" };
      } else {
        const parsed = jobHelperOutputSchema.parse(extractJsonText(first.text));
        result = { ...parsed, provider: "gemini-flash" };
      }
    } catch {
      result = fallbackJobHelper(params);
    }
  }

  const fairWage = evaluateFairWage({
    city: result.city,
    trade: result.trade,
    budgetMinInr: result.suggestedBudgetMinInr,
    budgetMaxInr: result.suggestedBudgetMaxInr,
    durationDays: result.durationDays,
  });

  return { job: result, fairWage };
}

/**
 * AI Feature 7: Multilingual Work Resume Generator (Gemini Pro + fallback).
 */
export async function runWorkResumeAI(params: {
  worker: WorkerProfile;
  locale: LocaleCode;
}): Promise<WorkResumeOutput> {
  const ai = getGeminiClient();
  if (!ai) {
    return fallbackWorkResume(params.worker, params.locale);
  }
  try {
    const prompt = `${buildWorkResumePrompt(params.locale)}\nWorker JSON: ${JSON.stringify({
      workerCode: params.worker.workerCode,
      displayName: params.worker.displayName,
      trade: params.worker.primaryTrade,
      skills: params.worker.skills,
      years: params.worker.yearsExperience,
      city: params.worker.city,
      area: params.worker.area,
      completedJobs: params.worker.completedJobsCount,
      avgRating: params.worker.avgRating,
      trustScore: params.worker.trustScore,
      kycVerified: params.worker.kycVerified,
      dailyRateInr: params.worker.dailyRateInr,
    })}`;
    const res = await withTimeoutAndRetry(
      () =>
        ai.models.generateContent({
          model: getProModel(),
          contents: prompt,
          config: { temperature: 0.25, responseMimeType: "application/json" },
        }),
      { timeoutMs: 14000, retries: 0 }
    );
    const parsed = workResumeOutputSchema.parse(extractJsonText(res.text));
    return { ...parsed, language: params.locale, generatedBy: "gemini-pro" };
  } catch {
    return fallbackWorkResume(params.worker, params.locale);
  }
}

/**
 * AI Feature 8: Dispute-Safe Plain-Language Terms Summary (Gemini Pro + fallback).
 */
export async function runDisputeSummaryAI(params: {
  jobTitle: string;
  jobDescription: string;
  rateInr: number;
  durationDays: number;
  locale: LocaleCode;
}): Promise<DisputeSummaryOutput> {
  const ai = getGeminiClient();
  if (!ai) {
    return fallbackDisputeSummary(params);
  }
  try {
    const prompt = `${buildDisputeSummaryPrompt(params.locale)}\nJob: ${params.jobTitle}\nDetails: ${params.jobDescription}\nRate: ₹${params.rateInr}/day for ${params.durationDays} day(s).`;
    const res = await withTimeoutAndRetry(
      () =>
        ai.models.generateContent({
          model: getProModel(),
          contents: prompt,
          config: { temperature: 0.2, responseMimeType: "application/json" },
        }),
      { timeoutMs: 14000, retries: 0 }
    );
    const parsed = disputeSummaryOutputSchema.parse(extractJsonText(res.text));
    return { ...parsed, language: params.locale, generatedBy: "gemini-pro" };
  } catch {
    return fallbackDisputeSummary(params);
  }
}
