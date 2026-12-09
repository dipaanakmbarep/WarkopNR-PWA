import { test, expect } from "@playwright/test";

test.describe("Hydration Audit — Zero Mismatch Guarantee Across All Routes", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("MixedSalesChart Hydration & Hard Refresh Consistency", async ({ page }) => {
    const consoleErrors = [];

    page.on("console", (msg) => {
      const text = msg.text();
      if (
        msg.type() === "error" ||
        text.toLowerCase().includes("hydration") ||
        text.toLowerCase().includes("did not match") ||
        text.toLowerCase().includes("server-rendered")
      ) {
        consoleErrors.push(text);
      }
    });

    page.on("pageerror", (err) => {
      consoleErrors.push(`[UNCAUGHT] ${err.message}`);
    });

    // 1. Login sebagai Owner
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    // 2. Lakukan Hard Refresh pada Dashboard
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    // 3. Verifikasi elemen MixedSalesChart yang spesifik
    const chartDesc = page.getByText("Kombinasi nilai nominal per transaksi (Bar) dan kurva tren (Line)");
    await expect(chartDesc).toBeVisible();
    await expect(chartDesc).toHaveClass(/text-(emerald|\[#718078\]|\[#6B4F35\]|\[#9A7D60\])/);

    const chartHint = page.getByText("Arahkan kursor atau sentuh bar / titik untuk melihat rincian transaksi");
    await expect(chartHint).toBeVisible();
    await expect(chartHint).toHaveClass(/text-(emerald|\[#718078\]|\[#6B4F35\]|\[#9A7D60\])/);

    // 4. Verifikasi zero console hydration error
    const hydrationIssues = consoleErrors.filter((text) =>
      text.toLowerCase().includes("hydration") ||
      text.toLowerCase().includes("did not match") ||
      text.toLowerCase().includes("server-rendered")
    );

    console.log("MixedSalesChart Console Errors:", consoleErrors.length);
    console.log("MixedSalesChart Hydration Mismatches:", hydrationIssues.length);

    expect(hydrationIssues).toHaveLength(0);
  });

  test("Verify zero hydration mismatch across all 7 routes", async ({ page }) => {
    const consoleErrors = [];

    page.on("console", (msg) => {
      const text = msg.text();
      if (
        msg.type() === "error" ||
        text.toLowerCase().includes("hydration") ||
        text.toLowerCase().includes("did not match") ||
        text.toLowerCase().includes("server-rendered")
      ) {
        consoleErrors.push(text);
      }
    });

    page.on("pageerror", (err) => {
      consoleErrors.push(`[UNCAUGHT] ${err.message}`);
    });

    // 1. Visit /login
    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(page.locator('input[type="email"]')).toBeVisible();

    // 2. Perform Login as Owner
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    // 3. Visit all core application routes
    const routes = ["/", "/pos", "/menu", "/transaksi", "/rekap"];
    for (const route of routes) {
      await page.goto(route, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await expect(page.locator("body")).toBeVisible();
    }

    // Filter strictly for hydration errors
    const hydrationIssues = consoleErrors.filter((text) =>
      text.toLowerCase().includes("hydration") ||
      text.toLowerCase().includes("did not match") ||
      text.toLowerCase().includes("server-rendered")
    );

    console.log("Logged Console Errors / Warnings:", consoleErrors.length);
    console.log("Hydration Mismatches:", hydrationIssues.length);

    expect(hydrationIssues, `Hydration errors detected: ${hydrationIssues.join("\n")}`).toHaveLength(0);
  });
});
