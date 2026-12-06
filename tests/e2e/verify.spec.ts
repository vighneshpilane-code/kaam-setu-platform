import { expect, test } from "@playwright/test";

test.describe("Verification QR, Multilingual (EN/HI/MR), Mobile Layout & Theme Persistence", () => {
  test("verifies valid vs tampered QR state and rejects unauthenticated ID lookup without token", async ({
    page,
  }) => {
    // Sign in briefly to generate/obtain a signed Ed25519 verify link
    await page.goto("/auth?role=customer");
    await page.getByRole("button", { name: /Customer \/ Hiring/i }).click();
    await page.getByRole("button", { name: /Mobile \(\+91\) OTP/i }).click();
    await page.fill("#auth-phone", "+919822000001");
    await page.locator('input[type="checkbox"]').first().check();
    await page.getByRole("button", { name: /Send Verification OTP/i }).click();
    await page.fill("#auth-otp", "123456");
    await page.getByRole("button", { name: /Verify OTP & Continue/i }).click();
    await page.waitForURL(/\/dashboard\/customer/);

    const signResp = await page.evaluate(async () => {
      const csrfCookie = document.cookie
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith("kaamsetu_csrf="));
      const csrf = csrfCookie ? decodeURIComponent(csrfCookie.split("=")[1] ?? "") : "";
      const res = await fetch("/api/credentials/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-kaamsetu-csrf": csrf },
        body: JSON.stringify({ workerId: "KS-MH-PUN-000101" }),
      });
      return res.json() as Promise<{ token?: string }>;
    });
    expect(signResp.token).toBeTruthy();

    // Clear auth session cookies so we test anonymous Worker Lite QR scan behavior
    await page.context().clearCookies();

    // 1. Valid EN QR link shows Ed25519 Signature Authentic and redacts full worker name
    await page.goto(`/verify/KS-MH-PUN-000101?t=${encodeURIComponent(signResp.token!)}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Ed25519 QR Signature Authentic/i
    );
    await expect(page.getByText(/Verified Holder \(KS-MH-PUN-000101\)/i)).toBeVisible();

    // 2. Tampered QR signature triggers explicit tamper alert with zero crash
    await page.goto(
      `/verify/KS-MH-PUN-000101?t=${encodeURIComponent(signResp.token!.slice(0, -4) + "AAAA")}`
    );
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Signature Tampered or Expired/i
    );

    // 3. Valid QR link renders localized HI and MR strings without mobile Devanagari overflow
    const verifyLocaleChecks: Array<{ path: string; expected: RegExp }> = [
      {
        path: `/hi/verify/KS-MH-PUN-000101?t=${encodeURIComponent(signResp.token!)}`,
        expected: /Ed25519 QR हस्ताक्षर प्रमाणित/,
      },
      {
        path: `/mr/verify/KS-MH-PUN-000101?t=${encodeURIComponent(signResp.token!)}`,
        expected: /Ed25519 QR स्वाक्षरी खरी/,
      },
    ];
    for (const check of verifyLocaleChecks) {
      await page.goto(check.path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(check.expected);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow).toBe(false);
    }

    // 4. Unauthenticated plain ID (no QR token) redirects cleanly to /auth
    await page.goto("/verify/KS-MH-PUN-000101");
    await page.waitForURL(/\/auth/);
  });

  test("renders EN, HI, and MR without mobile Devanagari overflow and persists theme toggle", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("kaamsetu_tour_seen_v1", "1");
    });

    const localeExpectations: Array<{ path: string; headingRegex: RegExp }> = [
      { path: "/", headingRegex: /verifiable credential/i },
      { path: "/hi", headingRegex: /प्रमाणित पहचान/i },
      { path: "/mr", headingRegex: /प्रमाणित ओळख/i },
    ];

    for (const loc of localeExpectations) {
      await page.goto(loc.path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(loc.headingRegex);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow).toBe(false);
    }

    // Theme cycle Light -> Dark -> Contrast + reload persistence
    await page.goto("/");
    const themeBtn = page.getByRole("button", { name: /Switch theme/i });
    await themeBtn.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: /Switch theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "contrast");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "contrast");
  });
});
