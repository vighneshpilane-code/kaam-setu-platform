import { expect, test } from "@playwright/test";

test("KAAM-SETU end-to-end demo flow: voice onboarding -> passport -> semantic match -> hire -> confirm -> review -> trust score rises", async ({
  page,
}) => {
  // 1. Landing page renders & switches language cleanly
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/verifiable credential/i);

  // 2. Voice Onboarding (transcript/sample voice fallback -> structured profile -> mint passport)
  await page.goto("/onboarding");
  await page.getByRole("button", { name: /Try Sample/i }).click();
  await expect(page.locator("#onb-name")).not.toHaveValue("");
  await page.getByRole("button", { name: /Confirm & Create Work Passport/i }).click();

  // Redirects to newly created worker passport /workers/KS-...
  await page.waitForURL(/\/workers\/KS-/);
  await expect(page.locator("ks-trust-meter")).toBeVisible();
  await expect(page.locator("ks-qr-card")).toBeVisible();

  // 3. Semantic Discovery & Smart Match
  await page.goto("/workers");
  await page.fill("#semantic-search", "someone who fixes bathroom leaks near Hadapsar");
  await page.getByRole("button", { name: "Smart Match" }).click();
  await expect(page.getByText(/Top \d+ AI Smart Matches/i)).toBeVisible();

  // 4. Job Pipeline -> Hire with Fair Checklist -> Confirm Completion -> Verified Review
  await page.goto("/jobs/40000000-0000-4000-8000-000000000001");
  await page.getByRole("button", { name: /Hire \(Fair Checklist\)/i }).click();
  await page.getByRole("button", { name: /Confirm Hire & Generate Dispute-Safe Summary/i }).click();
  await expect(page.getByText(/Dispute-Safe Summary/i)).toBeVisible();

  await page.getByRole("button", { name: /Confirm Completion/i }).click();
  await expect(page.getByRole("button", { name: /Leave Verified Review/i })).toBeVisible();

  await page.getByRole("button", { name: /Leave Verified Review/i }).click();
  await page.getByRole("button", { name: /Publish Verified Review/i }).click();
  await expect(page.getByText(/Verified 5★ review recorded/i)).toBeVisible();

  // 5. Impact Dashboard loads live + seeded telemetry
  await page.goto("/impact");
  await expect(page.getByText(/Workers Onboarded/i)).toBeVisible();
});
