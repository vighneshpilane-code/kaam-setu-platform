import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  JobApplication,
  JobPosting,
  PortfolioItem,
  ReviewItem,
  WorkerProfile,
} from "@/lib/types";

function getLiveAdmin() {
  if (isDemoMode() || !isSupabaseConfigured()) return null;
  return createSupabaseAdminClient();
}

export async function syncWorkerToSupabase(worker: WorkerProfile): Promise<void> {
  const admin = getLiveAdmin();
  if (!admin) return;
  try {
    await admin.from("profiles").upsert({
      id: worker.profileId,
      role: "worker",
      full_name: worker.displayName,
      preferred_locale: worker.languages[0] ?? "hi",
      email: worker.email ?? null,
      email_verified_at: worker.email ? new Date().toISOString() : null,
      dpdp_consent_at: new Date().toISOString(),
    });

    await admin.from("private_contacts").upsert({
      profile_id: worker.profileId,
      phone_e164: worker.phoneE164 || null,
      email: worker.email ?? null,
      ekyc_status: worker.kycVerified ? "verified_simulated" : "unverified",
      ekyc_last4: worker.ekycLast4 ?? null,
    });

    await admin.from("workers").upsert({
      id: worker.id,
      profile_id: worker.profileId,
      worker_code: worker.workerCode,
      display_name: worker.displayName,
      primary_trade: worker.primaryTrade,
      skills: worker.skills,
      years_experience: worker.yearsExperience,
      city: worker.city,
      state_code: worker.stateCode,
      area: worker.area,
      location: `POINT(${worker.lng} ${worker.lat})`,
      availability: worker.availability,
      preferred_work_type: worker.preferredWorkType,
      daily_rate_inr: worker.dailyRateInr,
      languages: worker.languages,
      bio: worker.bio,
      email: worker.email ?? null,
      voice_created: worker.voiceCreated,
      onboarding_seconds: worker.onboardingSeconds ?? null,
      kyc_verified: worker.kycVerified,
      response_rate: worker.responseRate,
      avg_rating: worker.avgRating,
      total_reviews: worker.totalReviews,
      completed_jobs_count: worker.completedJobsCount,
      trust_score: worker.trustScore,
      trust_breakdown: worker.trustBreakdown,
    });
  } catch {
    // Non-fatal fallback when FK auth.users row is demo-synthesized
  }
}

export async function syncPortfolioToSupabase(item: PortfolioItem): Promise<void> {
  const admin = getLiveAdmin();
  if (!admin) return;
  try {
    await admin.from("portfolio_items").upsert({
      id: item.id.startsWith("port-") ? undefined : item.id,
      worker_id: item.workerId,
      title: item.title,
      category: item.category,
      description: item.description,
      skills_shown: item.skillsShown,
      media_type: item.mediaType,
      before_url: item.beforeUrl ?? null,
      after_url: item.afterUrl,
      sha256_hash: item.sha256Hash,
      perceptual_hash: item.perceptualHash,
      exif_geo_present: item.exifGeoPresent,
      exif_timestamp: item.exifTimestamp ?? null,
      is_duplicate: item.isDuplicate,
      ai_quality_score: item.aiQualityScore,
      ai_authenticity_score: item.aiAuthenticityScore,
      authenticity_notes: item.authenticityNotes ?? null,
      verified_by_site: item.verifiedBySite,
      sort_order: item.sortOrder,
      language: item.language,
    });
  } catch {
    // ignore non-UUID demo IDs if live DB not seeded
  }
}

export async function syncJobToSupabase(job: JobPosting): Promise<void> {
  const admin = getLiveAdmin();
  if (!admin) return;
  try {
    await admin.from("jobs").upsert({
      id: job.id,
      customer_id: job.customerId,
      title: job.title,
      description: job.description,
      trade: job.trade,
      required_skills: job.requiredSkills,
      city: job.city,
      area: job.area,
      location: `POINT(${job.lng} ${job.lat})`,
      budget_min_inr: job.budgetMinInr,
      budget_max_inr: job.budgetMaxInr,
      duration_days: job.durationDays,
      fair_wage_flag: job.fairWageFlag,
      fair_wage_hint: job.fairWageHint,
      status: job.status,
    });
  } catch {
    // ignore if customer profile isn't in auth.users
  }
}

export async function syncApplicationToSupabase(app: JobApplication): Promise<void> {
  const admin = getLiveAdmin();
  if (!admin) return;
  try {
    await admin.from("job_applications").upsert({
      id: app.id.startsWith("app-") ? undefined : app.id,
      job_id: app.jobId,
      worker_id: app.workerId,
      status: app.status,
      worker_note: app.workerNote ?? null,
      proposed_rate_inr: app.proposedRateInr ?? null,
      match_score: app.matchScore ?? null,
      match_reason: app.matchReason ?? null,
      fair_checklist_confirmed: app.fairChecklistConfirmed,
      dispute_summary: app.disputeSummary ?? null,
      customer_confirmed_complete: app.customerConfirmedComplete,
      worker_confirmed_complete: app.workerConfirmedComplete,
      escrow_status: app.escrowStatus ?? "unfunded",
      escrow_amount_inr: app.escrowAmountInr ?? null,
      escrow_upi_ref: app.escrowUpiRef ?? null,
      escrow_updated_at: new Date().toISOString(),
    });
  } catch {
    // ignore
  }
}

export async function syncReviewToSupabase(review: ReviewItem): Promise<void> {
  const admin = getLiveAdmin();
  if (!admin) return;
  try {
    await admin.from("reviews").insert({
      job_id: review.jobId,
      application_id: review.applicationId,
      worker_id: review.workerId,
      customer_id: review.customerId,
      rating: review.rating,
      comment: review.comment,
      tags: review.tags,
    });
  } catch {
    // ignore
  }
}
