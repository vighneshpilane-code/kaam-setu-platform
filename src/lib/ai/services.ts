import {
  executeFairWageToolCall,
  FAIR_WAGE_TOOL_DECLARATION,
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
import { rankWorkersSmartMatch, type WorkerMatchResult } from "@/lib/ai/matching";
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
import { evaluateFairWage } from "@/lib/geo/wages";
import { sanitizeAiUntrustedText } from "@/lib/security/upload";
import type { LocaleCode, TradeType, WorkerProfile } from "@/lib/types";

export { rankWorkersSmartMatch, type WorkerMatchResult };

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
