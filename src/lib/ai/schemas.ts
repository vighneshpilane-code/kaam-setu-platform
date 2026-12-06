import { z } from "zod";
import { LOCALES, TRADES, WORK_PREFERENCES } from "@/lib/types";

export const voiceOnboardOutputSchema = z.object({
  transcript: z.string().min(1),
  displayName: z.string().min(2).max(80),
  primaryTrade: z.enum(TRADES),
  skills: z.array(z.string().min(2)).min(1).max(8),
  yearsExperience: z.number().int().min(0).max(60),
  city: z.string().min(2).max(60),
  area: z.string().min(2).max(80),
  dailyRateInr: z.number().int().min(250).max(10000),
  preferredWorkType: z.enum(WORK_PREFERENCES),
  languages: z.array(z.enum(LOCALES)).min(1),
  bio: z.string().min(10).max(400),
  readBackSummary: z.string().min(10).max(400),
  confidence: z.number().min(0).max(1),
});

export type VoiceOnboardOutput = z.infer<typeof voiceOnboardOutputSchema> & {
  provider: "gemini-flash" | "deterministic-fallback";
};

export const photoPortfolioOutputSchema = z.object({
  title: z.string().min(3).max(120),
  category: z.enum(TRADES),
  skillsShown: z.array(z.string().min(2)).min(1).max(6),
  description: z.string().min(10).max(500),
  qualityScore: z.number().int().min(0).max(100),
  authenticityScore: z.number().int().min(0).max(100),
  plausiblyRealSiteWork: z.boolean(),
  authenticityNotes: z.string().min(5).max(300),
});

export type PhotoPortfolioOutput = z.infer<typeof photoPortfolioOutputSchema> & {
  provider: "gemini-flash-vision" | "gemini-pro-vision" | "deterministic-fallback";
};

export const jobHelperOutputSchema = z.object({
  title: z.string().min(4).max(120),
  description: z.string().min(10).max(800),
  trade: z.enum(TRADES),
  requiredSkills: z.array(z.string().min(2)).min(1).max(6),
  city: z.string().min(2).max(60),
  area: z.string().min(2).max(80),
  durationDays: z.number().int().min(1).max(90),
  suggestedBudgetMinInr: z.number().int().min(300),
  suggestedBudgetMaxInr: z.number().int().min(300),
});

export type JobHelperOutput = z.infer<typeof jobHelperOutputSchema> & {
  provider: "gemini-flash" | "deterministic-fallback";
};

export const disputeSummaryOutputSchema = z.object({
  plainTitle: z.string().min(4).max(140),
  scopeBullets: z.array(z.string().min(4)).min(2).max(6),
  paymentSchedule: z.string().min(6).max(300),
  toolsAndMaterials: z.string().min(6).max(300),
  cancellationAndSafety: z.string().min(6).max(300),
});

export type DisputeSummaryOutput = z.infer<typeof disputeSummaryOutputSchema> & {
  language: "en" | "hi" | "mr";
  generatedBy: "gemini-pro" | "deterministic-fallback";
};

export const workResumeOutputSchema = z.object({
  headline: z.string().min(5).max(160),
  summaryParagraph: z.string().min(20).max(600),
  verifiedHighlights: z.array(z.string().min(5)).min(2).max(6),
  skillMatrix: z.array(z.string().min(2)).min(1).max(10),
  trustStatement: z.string().min(10).max(300),
});

export type WorkResumeOutput = z.infer<typeof workResumeOutputSchema> & {
  language: "en" | "hi" | "mr";
  generatedBy: "gemini-pro" | "deterministic-fallback";
};
