import { z } from "zod";

export const LOCALES = ["en", "hi", "mr"] as const;
export type LocaleCode = (typeof LOCALES)[number];

export const TRADES = [
  "mason",
  "carpenter",
  "electrician",
  "plumber",
  "painter",
  "welder",
  "labourer",
] as const;
export type TradeType = (typeof TRADES)[number];

export const AVAILABILITY_STATES = ["available", "busy", "offline"] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATES)[number];

export const WORK_PREFERENCES = ["daily_wage", "contract", "both"] as const;
export type WorkPreference = (typeof WORK_PREFERENCES)[number];

export const APPLICATION_STATUSES = [
  "applied",
  "shortlisted",
  "hired",
  "in_progress",
  "completed",
  "rejected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const JOB_STATUSES = ["open", "in_progress", "completed", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export interface TrustComponent {
  key: "identity" | "portfolio" | "jobs" | "ratings" | "completeness" | "response";
  label: string;
  score: number;
  maxScore: number;
  explanation: string;
}

export interface TrustScoreResult {
  total: number;
  tier: "starter" | "verified" | "trusted_pro";
  components: TrustComponent[];
  breakdownMap: Record<TrustComponent["key"], number>;
}

export interface PortfolioItem {
  id: string;
  workerId: string;
  title: string;
  category: TradeType;
  description: string;
  skillsShown: string[];
  mediaType: "image" | "video";
  beforeUrl?: string | null;
  afterUrl: string;
  videoPosterUrl?: string | null;
  sha256Hash: string;
  perceptualHash: string;
  exifGeoPresent: boolean;
  exifTimestamp?: string | null;
  isDuplicate: boolean;
  aiQualityScore: number;
  aiAuthenticityScore: number;
  authenticityNotes?: string | null;
  verifiedBySite: boolean;
  sortOrder: number;
  language: LocaleCode;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  jobId: string;
  applicationId: string;
  workerId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  tags: string[];
  createdAt: string;
}

export interface WorkerProfile {
  id: string;
  profileId: string;
  workerCode: string;
  displayName: string;
  primaryTrade: TradeType;
  skills: string[];
  yearsExperience: number;
  city: string;
  stateCode: string;
  area: string;
  lat: number;
  lng: number;
  availability: AvailabilityStatus;
  preferredWorkType: WorkPreference;
  dailyRateInr: number;
  languages: LocaleCode[];
  bio: string;
  photoUrl?: string | null;
  voiceCreated: boolean;
  onboardingSeconds?: number | null;
  kycVerified: boolean;
  ekycLast4?: string | null;
  phoneE164?: string;
  email?: string;
  publicContactOptIn?: boolean;
  responseRate: number;
  avgRating: number;
  totalReviews: number;
  completedJobsCount: number;
  trustScore: number;
  trustBreakdown: TrustScoreResult;
  credentialJws?: string | null;
  credentialIssuedAt?: string | null;
  portfolio: PortfolioItem[];
  reviews: ReviewItem[];
  createdAt: string;
}

export interface JobPosting {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  description: string;
  trade: TradeType;
  requiredSkills: string[];
  city: string;
  area: string;
  lat: number;
  lng: number;
  budgetMinInr: number;
  budgetMaxInr: number;
  durationDays: number;
  fairWageFlag: boolean;
  fairWageHint: string;
  status: JobStatus;
  createdAt: string;
}

export interface DisputeSafeSummary {
  plainTitle: string;
  scopeBullets: string[];
  paymentSchedule: string;
  toolsAndMaterials: string;
  cancellationAndSafety: string;
  language: LocaleCode;
  generatedBy: "gemini-pro" | "deterministic-fallback";
}

export interface JobApplication {
  id: string;
  jobId: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  workerTrade: TradeType;
  workerTrustScore: number;
  status: ApplicationStatus;
  workerNote?: string;
  proposedRateInr?: number;
  matchScore?: number;
  matchReason?: string;
  fairChecklistConfirmed: boolean;
  disputeSummary?: DisputeSafeSummary | null;
  customerConfirmedComplete: boolean;
  workerConfirmedComplete: boolean;
  escrowStatus?: "unfunded" | "held_demo" | "released_demo";
  escrowAmountInr?: number;
  escrowUpiRef?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  eventType:
    | "job.posted"
    | "application.shortlisted"
    | "job.hired"
    | "job.completed"
    | "review.received"
    | "ekyc.verified";
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface CityWageBenchmark {
  city: string;
  trade: TradeType;
  indicativeMinDailyInr: number;
  indicativeFairDailyInr: number;
  indicativeSkilledDailyInr: number;
  sourceNote: string;
}

export interface DemoSession {
  jti?: string;
  iat?: number;
  exp?: number;
  uaHash?: string;
  userId: string;
  role: "worker" | "customer";
  displayName: string;
  phoneE164: string;
  email?: string;
  workerId?: string;
  workerCode?: string;
  locale: LocaleCode;
  dpdpConsentAt?: string;
  authMethod: "otp" | "webauthn" | "demo";
}

// --- Zod Validation Schemas ---
export const workerOnboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  primaryTrade: z.enum(TRADES),
  skills: z.array(z.string().trim().min(2).max(50)).min(1).max(12),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().min(2).max(80),
  availability: z.enum(AVAILABILITY_STATES).default("available"),
  preferredWorkType: z.enum(WORK_PREFERENCES).default("both"),
  dailyRateInr: z.coerce.number().int().min(250).max(10000),
  languages: z.array(z.enum(LOCALES)).min(1).default(["hi"]),
  bio: z.string().trim().max(500).default(""),
  voiceCreated: z.boolean().default(false),
  onboardingSeconds: z.coerce.number().int().min(1).max(600).optional(),
  phoneE164: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/)
    .optional(),
  dpdpConsent: z.boolean().default(true),
});

export const jobCreateSchema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(10).max(1200),
  trade: z.enum(TRADES),
  requiredSkills: z.array(z.string().trim().min(2).max(50)).default([]),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().min(2).max(80),
  budgetMinInr: z.coerce.number().int().min(200).max(500000),
  budgetMaxInr: z.coerce.number().int().min(200).max(500000),
  durationDays: z.coerce.number().int().min(1).max(180).default(1),
});

export const reviewCreateSchema = z.object({
  jobId: z.string().min(4),
  applicationId: z.string().min(4),
  workerId: z.string().min(4),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(600),
  tags: z.array(z.string().trim().min(2).max(32)).max(6).default([]),
});
