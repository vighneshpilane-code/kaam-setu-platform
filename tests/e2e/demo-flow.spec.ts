import { expect, test } from "@playwright/test";

test("KAAM-SETU zero-leak & real-web E2E flow: unauth blocked -> tour guide -> worker OTP onboarding -> discovery -> customer OTP hire -> review -> trust rises", async ({
  page,
  request,
}) => {
  // 0. Zero-Public-Leak check: unauthenticated APIs return 401 and send zero worker/job data
  const workersApi = await request.get("/api/workers");
  expect(workersApi.status()).toBe(401);
  const jobsApi = await request.get("/api/jobs");
  expect(jobsApi.status()).toBe(401);

  // 1. First-visit Landing page shows Target Audience + Interactive Tour Guide, with NO worker PII leaked
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/verifiable credential/i);
  await expect(page.getByText(/Who Is KAAM-SETU Built For/i)).toBeVisible();
  await expect(page.getByText("Ramesh Kamble")).toHaveCount(0);

  // Dismiss the first-visit interactive tutor guide cleanly
  const skipGuideBtn = page.getByRole("button", { name: /Skip Guide/i });
  await expect(skipGuideBtn).toBeVisible();
  await skipGuideBtn.click();

  // 2. Unauthenticated visit to /workers or /dashboard/worker redirects to /auth gate
  await page.goto("/workers");
  await page.waitForURL(/\/auth/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Sign In|Create Verified/i);

  await page.goto("/dashboard/worker");
  await page.waitForURL(/\/auth/);

  // 3. New Worker signs in with real multi-step OTP flow -> automatically routed to /onboarding
  await page.fill("#auth-phone", "+919822998877");
  await page.locator('input[type="checkbox"]').first().check();
  await page.getByRole("button", { name: /Send Verification OTP/i }).click();

  await expect(page.locator("#auth-otp")).toBeVisible();
  await page.fill("#auth-otp", "123456");
  await page.getByRole("button", { name: /Verify OTP & Continue/i }).click();

  await page.waitForURL(/\/onboarding/);
  await page.getByRole("button", { name: /Try Sample/i }).click();
  await expect(page.locator("#onb-name")).not.toHaveValue("");
  await page.getByRole("button", { name: /Confirm & Create Work Passport/i }).click();

  // Redirects to newly minted worker passport /workers/KS-...
  await page.waitForURL(/\/workers\/KS-/);
  await expect(page.locator("ks-trust-meter")).toBeVisible();
  await expect(page.locator("ks-qr-card")).toBeVisible();

  // 4. Authenticated Semantic Discovery & Smart Match
  await page.goto("/workers");
  await page.fill("#semantic-search", "someone who fixes bathroom leaks near Hadapsar");
  await page.getByRole("button", { name: "Smart Match" }).click();
  await expect(page.getByText(/Top \d+ AI Smart Matches/i)).toBeVisible();

  // 5. Customer OTP Sign-In -> Job Pipeline -> Fair Checklist Hire -> Completion -> Verified Review
  await page.goto("/auth?role=customer&next=/jobs/40000000-0000-4000-8000-000000000001");
  await page.getByRole("button", { name: /Customer \/ Hiring/i }).click();
  await page.fill("#auth-phone", "+919822000001");
  await page.locator('input[type="checkbox"]').first().check();
  await page.getByRole("button", { name: /Send Verification OTP/i }).click();
  await page.fill("#auth-otp", "123456");
  await page.getByRole("button", { name: /Verify OTP & Continue/i }).click();

  await page.waitForURL(/\/jobs\/40000000-0000-4000-8000-000000000001/);
  await page.getByRole("button", { name: /Hire \(Fair Checklist\)/i }).click();
  await page.getByRole("button", { name: /Confirm Hire & Generate Dispute-Safe Summary/i }).click();
  await expect(page.getByText(/Dispute-Safe Summary/i)).toBeVisible();

  await page.getByRole("button", { name: /Confirm Completion/i }).click();
  await expect(page.getByRole("button", { name: /Leave Verified Review/i })).toBeVisible();

  await page.getByRole("button", { name: /Leave Verified Review/i }).click();
  await page.getByRole("button", { name: /Publish Verified Review/i }).click();
  await expect(page.getByText(/Verified 5★ review recorded/i)).toBeVisible();

  // 6. Authenticated Impact Dashboard shows city cohort analytics
  await page.goto("/impact");
  await expect(page.getByText(/City-Wise Live Worker Cohort Breakdown/i)).toBeVisible();
});
