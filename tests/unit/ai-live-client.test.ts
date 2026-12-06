import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSeedWorkers } from "@/lib/demo/seed-data";

const generateContentMock = vi.fn();
const embedContentMock = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class MockGoogleGenAI {
      models = {
        generateContent: generateContentMock,
        embedContent: embedContentMock,
      };
    },
    Type: { OBJECT: "OBJECT", STRING: "STRING" },
  };
});

import { getCachedTextEmbedding } from "@/lib/ai/client";
import {
  buildDisputeSummaryPrompt,
  buildJobHelperPrompt,
  buildPhotoPortfolioPrompt,
  buildVoiceOnboardPrompt,
  buildWorkResumePrompt,
} from "@/lib/ai/prompts";
import {
  rankWorkersSmartMatch,
  runDisputeSummaryAI,
  runJobHelperAI,
  runPhotoPortfolioAI,
  runVoiceOnboardingAI,
  runWorkResumeAI,
} from "@/lib/ai/services";

describe("AI Prompts & Mocked Gemini Live Paths", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    generateContentMock.mockReset();
    embedContentMock.mockReset();
  });

  it("renders all localization-aware prompt builders with optional hints", () => {
    expect(buildVoiceOnboardPrompt("hi")).toContain("Transcribe the attached audio");
    expect(buildVoiceOnboardPrompt("mr", "माझं नाव विठ्ठल")).toContain("माझं नाव विठ्ठल");
    expect(
      buildPhotoPortfolioPrompt({
        locale: "en",
        exifGeoPresent: true,
        tradeHint: "mason",
        captionHint: "Tile work",
      })
    ).toContain("EXIF GPS present: yes");
    expect(buildPhotoPortfolioPrompt({ locale: "hi", exifGeoPresent: false })).toContain(
      "EXIF GPS present: no"
    );
    expect(buildJobHelperPrompt("mr", "नळ दुरुस्त करायचा आहे")).toContain("default Pune");
    expect(buildDisputeSummaryPrompt("hi")).toContain("Hindi");
    expect(buildWorkResumePrompt("mr")).toContain("Marathi");
  });

  it("executes live Gemini Flash/Pro, function-calling, embedding cache, and error fallbacks", async () => {
    vi.stubEnv("GEMINI_API_KEY", "AIzaTestLiveMockKey123456");

    // 1. Live embedding + memory cache hit + error fallback
    embedContentMock.mockResolvedValueOnce({
      embeddings: [{ values: [0.5, 0.5, 0.5, 0.5] }],
    });
    const liveVec = await getCachedTextEmbedding("unique-live-embed-query");
    expect(liveVec).toEqual([0.5, 0.5, 0.5, 0.5]);
    const cachedVec = await getCachedTextEmbedding("UNIQUE-LIVE-EMBED-QUERY");
    expect(cachedVec).toEqual([0.5, 0.5, 0.5, 0.5]);
    expect(embedContentMock).toHaveBeenCalledTimes(1);

    embedContentMock.mockRejectedValueOnce(new Error("Embedding quota exhausted"));
    const fallbackVec = await getCachedTextEmbedding("unique-embed-fallback-query");
    expect(fallbackVec).toHaveLength(64);

    // 2. Voice onboarding live + invalid JSON fallback
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        transcript: "मेरा नाम सुरेश है",
        displayName: "Suresh Kumar",
        primaryTrade: "plumber",
        skills: ["pipe fitting", "leak repair"],
        yearsExperience: 6,
        city: "Pune",
        area: "Hadapsar",
        dailyRateInr: 950,
        preferredWorkType: "daily_wage",
        languages: ["hi"],
        bio: "पुणे में 6 साल के अनुभव वाले कुशल प्लंबर।",
        readBackSummary: "सुरेश कुमार, प्लंबर, पुणे, ₹950 प्रतिदिन।",
        confidence: 0.92,
      }),
    });
    const voiceLive = await runVoiceOnboardingAI({
      audioBase64: "AQID",
      mimeType: "audio/webm",
      locale: "hi",
    });
    expect(voiceLive.provider).toBe("gemini-flash");
    expect(voiceLive.displayName).toBe("Suresh Kumar");

    generateContentMock.mockResolvedValue({ text: "not-valid-json" });
    const voiceRecovered = await runVoiceOnboardingAI({
      transcript: "carpenter Pune",
      locale: "en",
    });
    expect(voiceRecovered.provider).toBe("deterministic-fallback");

    // 3. Photo portfolio live + fallback
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        title: "Copper Piping Installation",
        category: "plumber",
        skillsShown: ["pipe fitting", "pressure testing"],
        description: "Neat concealed CPVC and brass valve assembly completed.",
        qualityScore: 91,
        authenticityScore: 94,
        plausiblyRealSiteWork: true,
        authenticityNotes: "Consistent site lighting and EXIF metadata.",
      }),
    });
    const photoLive = await runPhotoPortfolioAI({
      imageBase64: "AQID",
      mimeType: "image/webp",
      locale: "en",
      exifGeoPresent: true,
    });
    expect(photoLive.provider).toBe("gemini-flash-vision");

    generateContentMock.mockRejectedValue(new Error("Vision timeout"));
    const photoFallback = await runPhotoPortfolioAI({
      imageBase64: "AQID",
      locale: "en",
      exifGeoPresent: false,
    });
    expect(photoFallback.provider).toBe("deterministic-fallback");

    // 4. Job helper with function call + direct JSON + fallback
    const validJobJson = JSON.stringify({
      title: "Fix Kitchen Sink Drainage",
      description: "Replace leaking P-trap and reseal ceramic sink joint cleanly.",
      trade: "plumber",
      requiredSkills: ["pipe fitting", "drainage"],
      city: "Pune",
      area: "Kothrud",
      durationDays: 1,
      suggestedBudgetMinInr: 850,
      suggestedBudgetMaxInr: 1100,
    });
    generateContentMock
      .mockResolvedValueOnce({
        functionCalls: [
          { name: "lookup_fair_wage_band", args: { city: "Pune", trade: "plumber" } },
        ],
      })
      .mockResolvedValueOnce({ text: `\`\`\`json\n${validJobJson}\n\`\`\`` });

    const jobTool = await runJobHelperAI({
      roughNeed: "Kitchen sink leaking in Kothrud",
      city: "Pune",
      locale: "en",
    });
    expect(jobTool.job.provider).toBe("gemini-flash");
    expect(jobTool.fairWage.isUnderpaid).toBe(false);

    generateContentMock.mockResolvedValueOnce({ text: validJobJson });
    const jobDirect = await runJobHelperAI({ roughNeed: "Sink repair", locale: "en" });
    expect(jobDirect.job.provider).toBe("gemini-flash");

    generateContentMock.mockResolvedValueOnce({ text: undefined });
    const jobFallback = await runJobHelperAI({ roughNeed: "Plumber needed", locale: "hi" });
    expect(jobFallback.job.provider).toBe("deterministic-fallback");

    // 5. Work resume live + fallback
    const worker = buildSeedWorkers()[0]!;
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        headline: "Verified Master Plumber — Pune",
        summaryParagraph: "8+ years delivering commercial and residential plumbing in Pune.",
        verifiedHighlights: ["Verified eKYC badge", "4.8/5 customer rating"],
        skillMatrix: ["CPVC", "Waterproofing"],
        trustStatement: "Backed by Ed25519 cryptographic credential.",
      }),
    });
    const resumeLive = await runWorkResumeAI({ worker, locale: "en" });
    expect(resumeLive.generatedBy).toBe("gemini-pro");

    generateContentMock.mockRejectedValueOnce(new Error("Model error"));
    const resumeFallback = await runWorkResumeAI({ worker, locale: "mr" });
    expect(resumeFallback.generatedBy).toBe("deterministic-fallback");

    // 6. Dispute summary live + fallback
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        plainTitle: "Clear Kitchen Plumbing Terms",
        scopeBullets: ["Complete pipe replacement", "Pressure leak test included"],
        paymentSchedule: "₹500 mobilization, ₹500 on completion.",
        toolsAndMaterials: "Worker brings standard wrench set; fittings billed at actuals.",
        cancellationAndSafety: "2-hour notice for reschedule; safe dry floor guaranteed.",
      }),
    });
    const disputeLive = await runDisputeSummaryAI({
      jobTitle: "Kitchen Sink Repair",
      jobDescription: "Fix sink",
      rateInr: 1000,
      durationDays: 1,
      locale: "en",
    });
    expect(disputeLive.generatedBy).toBe("gemini-pro");

    generateContentMock.mockRejectedValueOnce(new Error("Model error"));
    const disputeFallback = await runDisputeSummaryAI({
      jobTitle: "Kitchen Sink Repair",
      jobDescription: "Fix sink",
      rateInr: 1000,
      durationDays: 1,
      locale: "mr",
    });
    expect(disputeFallback.generatedBy).toBe("deterministic-fallback");

    // 7. Smart match with live embeddings + trade filter
    embedContentMock.mockResolvedValue({
      embeddings: [{ values: [0.25, 0.75, 0.1, 0.3] }],
    });
    const ranked = await rankWorkersSmartMatch({
      query: "Hadapsar plumber",
      workers: buildSeedWorkers(),
      tradeFilter: "plumber",
      limit: 3,
    });
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked.every((r) => r.worker.primaryTrade === "plumber")).toBe(true);
  });
});
