import { getDb, nextDemoId, recomputeWorkerTrust } from "@/lib/demo/db";
import { SEED_CUSTOMERS } from "@/lib/demo/seed-data";
import { workersRepo } from "@/lib/demo/workers-repo";
import { resolveCoordinates } from "@/lib/geo/distance";
import { evaluateFairWage } from "@/lib/geo/wages";
import type {
  ApplicationStatus,
  DisputeSafeSummary,
  JobApplication,
  JobPosting,
  NotificationItem,
  ReviewItem,
  WorkerProfile,
} from "@/lib/types";

export const jobsRepo = {
  getJobs(): JobPosting[] {
    return getDb().jobs;
  },

  getJobById(id: string): JobPosting | undefined {
    return getDb().jobs.find((j) => j.id === id);
  },

  createJob(input: {
    customerId: string;
    customerName: string;
    title: string;
    description: string;
    trade: JobPosting["trade"];
    requiredSkills: string[];
    city: string;
    area: string;
    budgetMinInr: number;
    budgetMaxInr: number;
    durationDays: number;
  }): JobPosting {
    const db = getDb();
    const coords = resolveCoordinates(input.city, input.area);
    const wageEval = evaluateFairWage({
      city: input.city,
      trade: input.trade,
      budgetMinInr: input.budgetMinInr,
      budgetMaxInr: input.budgetMaxInr,
      durationDays: input.durationDays,
    });

    const job: JobPosting = {
      id: `40000000-0000-4000-8000-${String(db.jobs.length + 1).padStart(12, "0")}`,
      customerId: input.customerId,
      customerName: input.customerName,
      title: input.title,
      description: input.description,
      trade: input.trade,
      requiredSkills: input.requiredSkills,
      city: input.city,
      area: input.area,
      lat: coords.lat,
      lng: coords.lng,
      budgetMinInr: input.budgetMinInr,
      budgetMaxInr: input.budgetMaxInr,
      durationDays: input.durationDays,
      fairWageFlag: wageEval.isUnderpaid,
      fairWageHint: wageEval.message,
      status: "open",
      createdAt: new Date().toISOString(),
    };

    db.jobs.unshift(job);
    return job;
  },

  getApplicationsForJob(jobId: string): JobApplication[] {
    return getDb().applications.filter((a) => a.jobId === jobId);
  },

  getApplicationsForWorker(workerId: string): JobApplication[] {
    return getDb().applications.filter((a) => a.workerId === workerId);
  },

  applyToJob(params: {
    jobId: string;
    workerId: string;
    workerNote?: string;
    proposedRateInr?: number;
    matchScore?: number;
    matchReason?: string;
  }): JobApplication | null {
    const db = getDb();
    const job = db.jobs.find((j) => j.id === params.jobId);
    const worker = workersRepo.getWorkerByIdOrCode(params.workerId);
    if (!job || !worker) return null;

    const existing = db.applications.find((a) => a.jobId === job.id && a.workerId === worker.id);
    if (existing) return existing;

    const app: JobApplication = {
      id: nextDemoId("app"),
      jobId: job.id,
      workerId: worker.id,
      workerCode: worker.workerCode,
      workerName: worker.displayName,
      workerTrade: worker.primaryTrade,
      workerTrustScore: worker.trustScore,
      status: "applied",
      workerNote: params.workerNote,
      proposedRateInr: params.proposedRateInr ?? worker.dailyRateInr,
      matchScore: params.matchScore,
      matchReason: params.matchReason,
      fairChecklistConfirmed: false,
      disputeSummary: null,
      customerConfirmedComplete: false,
      workerConfirmedComplete: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.applications.unshift(app);
    db.notifications.unshift({
      id: nextDemoId("notif"),
      userId: job.customerId,
      eventType: "job.posted",
      title: `New applicant: ${worker.displayName}`,
      body: `${worker.displayName} (Trust ${worker.trustScore}/100) applied to "${job.title}".`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/jobs/${job.id}`,
    });

    return app;
  },

  transitionApplication(params: {
    applicationId: string;
    nextStatus: ApplicationStatus;
    fairChecklistConfirmed?: boolean;
    disputeSummary?: DisputeSafeSummary | null;
    confirmCompleteBy?: "customer" | "worker";
  }): JobApplication | null {
    const db = getDb();
    const app = db.applications.find((a) => a.id === params.applicationId);
    if (!app) return null;

    const job = db.jobs.find((j) => j.id === app.jobId);
    const worker = db.workers.find((w) => w.id === app.workerId);

    app.status = params.nextStatus;
    app.updatedAt = new Date().toISOString();

    if (typeof params.fairChecklistConfirmed === "boolean") {
      app.fairChecklistConfirmed = params.fairChecklistConfirmed;
    }
    if (params.disputeSummary) {
      app.disputeSummary = params.disputeSummary;
    }
    if (params.confirmCompleteBy === "customer") app.customerConfirmedComplete = true;
    if (params.confirmCompleteBy === "worker") app.workerConfirmedComplete = true;

    if (job) {
      const escrowTotal = Math.max(
        job.budgetMinInr,
        (app.proposedRateInr ?? worker?.dailyRateInr ?? 850) * Math.max(1, job.durationDays)
      );

      if (params.nextStatus === "hired" || params.nextStatus === "in_progress") {
        job.status = "in_progress";
        app.escrowStatus = "held_demo";
        app.escrowAmountInr = app.escrowAmountInr ?? escrowTotal;
        app.escrowUpiRef =
          app.escrowUpiRef ??
          `UPI-KS-${job.id.slice(-4).toUpperCase()}-${app.id.slice(-4).toUpperCase()}`;
      } else if (params.nextStatus === "completed") {
        app.customerConfirmedComplete = true;
        job.status = "completed";
        app.escrowStatus = "released_demo";
        app.escrowAmountInr = app.escrowAmountInr ?? escrowTotal;
        app.escrowUpiRef =
          app.escrowUpiRef ??
          `UPI-KS-${job.id.slice(-4).toUpperCase()}-${app.id.slice(-4).toUpperCase()}`;
        if (worker) {
          worker.completedJobsCount += 1;
          recomputeWorkerTrust(worker);
          app.workerTrustScore = worker.trustScore;
        }
      }

      if (worker) {
        const eventMap: Partial<Record<ApplicationStatus, NotificationItem["eventType"]>> = {
          shortlisted: "application.shortlisted",
          hired: "job.hired",
          completed: "job.completed",
        };
        const evt = eventMap[params.nextStatus];
        if (evt) {
          db.notifications.unshift({
            id: nextDemoId("notif"),
            userId: worker.profileId,
            eventType: evt,
            title:
              params.nextStatus === "shortlisted"
                ? `Shortlisted for ${job.title}`
                : params.nextStatus === "hired"
                  ? `Hired for ${job.title}`
                  : `Job Completed: ${job.title}`,
            body:
              params.nextStatus === "hired"
                ? "Customer confirmed fair-employment checklist. Phone contact unlocked!"
                : params.nextStatus === "completed"
                  ? `Confirmed completion recorded! Trust Score updated to ${worker.trustScore}/100.`
                  : "You have been shortlisted — check job details.",
            read: false,
            createdAt: new Date().toISOString(),
            link: `/jobs/${job.id}`,
          });
        }
      }
    }

    return app;
  },

  addVerifiedReview(params: {
    jobId: string;
    applicationId: string;
    workerId: string;
    customerId: string;
    rating: number;
    comment: string;
    tags: string[];
  }): { review: ReviewItem; worker: WorkerProfile } | { error: string } {
    const db = getDb();
    const app = db.applications.find(
      (a) => a.id === params.applicationId && a.jobId === params.jobId
    );
    if (!app) return { error: "Job application not found." };
    if (app.status !== "completed" || !app.customerConfirmedComplete) {
      return { error: "Reviews are permitted only after job completion is confirmed." };
    }

    const worker = db.workers.find((w) => w.id === params.workerId);
    if (!worker) return { error: "Worker not found." };

    const already = worker.reviews.some((r) => r.applicationId === params.applicationId);
    if (already) return { error: "A verified review already exists for this completed job." };

    const customer = SEED_CUSTOMERS.find((c) => c.id === params.customerId);
    const review: ReviewItem = {
      id: nextDemoId("rev"),
      jobId: params.jobId,
      applicationId: params.applicationId,
      workerId: worker.id,
      customerId: params.customerId,
      customerName: customer?.name ?? "Verified Customer",
      rating: params.rating,
      comment: params.comment,
      tags: params.tags,
      createdAt: new Date().toISOString(),
    };

    worker.reviews.unshift(review);
    const prevTotal = worker.totalReviews;
    const prevSum = worker.avgRating * prevTotal;
    worker.totalReviews = prevTotal + 1;
    worker.avgRating = Math.round(((prevSum + params.rating) / worker.totalReviews) * 100) / 100;
    recomputeWorkerTrust(worker);

    db.notifications.unshift({
      id: nextDemoId("notif"),
      userId: worker.profileId,
      eventType: "review.received",
      title: `Verified ${params.rating}★ Review Received!`,
      body: `New review added to your Work Passport. Trust Score is now ${worker.trustScore}/100.`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/workers/${worker.workerCode}`,
    });

    return { review, worker };
  },
};
