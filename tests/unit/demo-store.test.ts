import { beforeEach, describe, expect, it } from "vitest";
import { demoStore } from "@/lib/demo/store";

describe("Demo Store Domain Repository & State Invariants", () => {
  beforeEach(() => {
    demoStore.resetDemoDatabase();
  });

  it("creates new worker passports, updates existing profiles, and computes code prefixes", () => {
    const created = demoStore.createOrUpdateWorker({
      profileId: "prof-new-900",
      displayName: "Mahesh Kale",
      primaryTrade: "electrician",
      skills: ["MCB wiring", "earthing"],
      yearsExperience: 6,
      city: "Mumbai",
      area: "Dadar",
      availability: "available",
      preferredWorkType: "contract",
      dailyRateInr: 1100,
      languages: ["mr", "hi"],
      bio: "Experienced Mumbai wireman.",
      voiceCreated: true,
      onboardingSeconds: 41,
      phoneE164: "+919820001234",
      email: "mahesh@example.com",
    });

    expect(created.workerCode).toMatch(/^KS-MH-MUM-/);
    expect(created.trustScore).toBeGreaterThan(0);
    expect(demoStore.getWorkerByIdOrCode(created.workerCode)?.id).toBe(created.id);

    const updated = demoStore.createOrUpdateWorker({
      profileId: "prof-new-900",
      displayName: "Mahesh Kale Pro",
      primaryTrade: "electrician",
      skills: ["MCB wiring", "earthing", "solar inverter"],
      yearsExperience: 7,
      city: "Mumbai",
      area: "Thane West",
      availability: "busy",
      preferredWorkType: "both",
      dailyRateInr: 1200,
      languages: ["mr", "en"],
      bio: "Updated Mumbai electrical contractor.",
      voiceCreated: false,
    });

    expect(updated.workerCode).toBe(created.workerCode);
    expect(updated.voiceCreated).toBe(true);
    expect(updated.dailyRateInr).toBe(1200);
  });

  it("detects perceptual/SHA duplicates and preserves unreferenced items during portfolio reorder", async () => {
    const worker = demoStore.getWorkers()[0]!;
    const initialCount = worker.portfolio.length;

    const unique = demoStore.addPortfolioItem(worker.id, {
      title: "Unique Bathroom Seal",
      category: "plumber",
      description: "Completed waterproof tile seal.",
      skillsShown: ["waterproofing"],
      mediaType: "image",
      beforeUrl: null,
      afterUrl: "/images/demo-work/plumbing-after.svg",
      sha256Hash: "unique-sha-99999",
      perceptualHash: "unique-phash-99999",
      exifGeoPresent: true,
      exifTimestamp: new Date().toISOString(),
      aiQualityScore: 90,
      aiAuthenticityScore: 92,
      authenticityNotes: "Clean capture",
      verifiedBySite: true,
      language: "en",
    });
    expect(unique?.item.isDuplicate).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 3));

    const duplicate = demoStore.addPortfolioItem(worker.id, {
      title: "Copy Attempt",
      category: "plumber",
      description: "Re-uploaded same hash.",
      skillsShown: ["waterproofing"],
      mediaType: "image",
      beforeUrl: null,
      afterUrl: "/images/demo-work/plumbing-after.svg",
      sha256Hash: "unique-sha-99999",
      perceptualHash: "unique-phash-99999",
      exifGeoPresent: false,
      exifTimestamp: null,
      aiQualityScore: 70,
      aiAuthenticityScore: 40,
      authenticityNotes: "Duplicate",
      verifiedBySite: false,
      language: "en",
    });
    expect(duplicate?.item.isDuplicate).toBe(true);

    const subsetOrder = [duplicate!.item.id];
    const reordered = demoStore.reorderPortfolio(worker.id, subsetOrder)!;
    expect(reordered.portfolio).toHaveLength(initialCount + 2);
    expect(reordered.portfolio[0]!.id).toBe(duplicate!.item.id);
    expect(demoStore.reorderPortfolio("nonexistent-id", ["a"])).toBeNull();
  });

  it("enforces confirmed-job review locking, phone privacy, and simulated eKYC", () => {
    const worker = demoStore.getWorkers().find((w) => !w.kycVerified) ?? demoStore.getWorkers()[0]!;
    const ekyc = demoStore.verifySimulatedEkyc(worker.id, "991234");
    expect(ekyc?.kycVerified).toBe(true);
    expect(ekyc?.ekycLast4).toBe("1234");
    expect(demoStore.verifySimulatedEkyc("missing-worker", "1234")).toBeNull();

    const job = demoStore.createJob({
      customerId: "10000000-0000-4000-8000-000000000001",
      customerName: "Ananya Deshmukh",
      title: "Repair Balcony Grill",
      description: "Weld loose railing joints and coat primer.",
      trade: "welder",
      requiredSkills: ["arc welding"],
      city: "Pune",
      area: "Hadapsar",
      budgetMinInr: 1800,
      budgetMaxInr: 2200,
      durationDays: 2,
    });
    expect(demoStore.getJobById(job.id)?.title).toBe("Repair Balcony Grill");

    const app = demoStore.applyToJob({ jobId: job.id, workerId: worker.id })!;
    expect(demoStore.applyToJob({ jobId: job.id, workerId: worker.id })?.id).toBe(app.id);

    // Before hire, customer cannot view phone or review
    expect(
      demoStore.canViewPhone(worker, {
        userId: job.customerId,
        role: "customer",
        displayName: "Ananya",
        phoneE164: "+919822000001",
        locale: "en",
        authMethod: "otp",
      })
    ).toBe(false);

    const prematureReview = demoStore.addVerifiedReview({
      jobId: job.id,
      applicationId: app.id,
      workerId: worker.id,
      customerId: job.customerId,
      rating: 5,
      comment: "Trying early review",
      tags: ["fast"],
    });
    expect("error" in prematureReview).toBe(true);

    demoStore.transitionApplication({
      applicationId: app.id,
      nextStatus: "hired",
      fairChecklistConfirmed: true,
    });
    expect(
      demoStore.canViewPhone(worker, {
        userId: job.customerId,
        role: "customer",
        displayName: "Ananya",
        phoneE164: "+919822000001",
        locale: "en",
        authMethod: "otp",
      })
    ).toBe(true);

    demoStore.transitionApplication({
      applicationId: app.id,
      nextStatus: "completed",
      confirmCompleteBy: "customer",
    });

    const okReview = demoStore.addVerifiedReview({
      jobId: job.id,
      applicationId: app.id,
      workerId: worker.id,
      customerId: job.customerId,
      rating: 5,
      comment: "Solid welding & clean primer coat.",
      tags: ["clean_work"],
    });
    expect("review" in okReview).toBe(true);

    const dupReview = demoStore.addVerifiedReview({
      jobId: job.id,
      applicationId: app.id,
      workerId: worker.id,
      customerId: job.customerId,
      rating: 4,
      comment: "Duplicate review test",
      tags: [],
    });
    expect("error" in dupReview).toBe(true);

    const report = demoStore.addSafetyReport({
      targetType: "job",
      targetId: job.id,
      category: "safety_concern",
      details: "Test safety check.",
    });
    expect(report.id).toMatch(/^rep-/);

    const sub = demoStore.savePushSubscription({
      userId: worker.profileId,
      endpoint: "https://push.example/sub/1",
      keys: { p256dh: "key-1", auth: "auth-1" },
    });
    expect(sub.endpoint).toContain("push.example");
    expect(demoStore.getNotificationsForUser().length).toBeGreaterThan(0);
    expect(demoStore.getImpactMetrics().cityBreakdown.length).toBeGreaterThan(0);
  });
});
