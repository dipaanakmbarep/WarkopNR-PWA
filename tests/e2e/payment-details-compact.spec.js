import { test, expect } from "@playwright/test";

const OWNER_EMAIL = "owner@test.com";
const PASSWORD = "password123";

const LAPTOP_VIEWPORTS = [
  { name: "Full HD (1080p)", width: 1920, height: 1080 },
  { name: "MacBook (900p)", width: 1440, height: 900 },
  { name: "Standard Laptop (768p)", width: 1366, height: 768 },
  { name: "HD Laptop (720p)", width: 1280, height: 720 },
  { name: "Mobile Phone (390p)", width: 390, height: 844 },
];

test.describe("Compact Payment Details (Cash & QRIS) Verification", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  for (const vp of LAPTOP_VIEWPORTS) {
    test(`Viewport ${vp.name} (${vp.width}x${vp.height}): Compact Cash & QRIS Cards`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. Login as Owner
      await page.goto("/login");
      await page.fill('input[type="email"]', OWNER_EMAIL);
      await page.fill('input[type="password"]', PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === "/");

      // 2. Check Summary Cards (Tunai & QRIS)
      const cashCard = page.locator("text=Pembayaran Tunai").locator("xpath=ancestor::div[contains(@class, 'bg-white')][1]");
      const qrisCard = page.locator("text=Pembayaran QRIS").locator("xpath=ancestor::div[contains(@class, 'bg-white')][1]");

      await expect(cashCard).toBeVisible();
      await expect(qrisCard).toBeVisible();

      // Verify compact card height on desktop/laptop (< 150px)
      if (vp.width >= 1024) {
        const cashBox = await cashCard.boundingBox();
        const qrisBox = await qrisCard.boundingBox();
        expect(cashBox).not.toBeNull();
        expect(qrisBox).not.toBeNull();
        expect(cashBox.height).toBeLessThan(140);
        expect(qrisBox.height).toBeLessThan(140);
      }

      // 3. Check PaymentComparison Component
      const comparisonHeading = page.getByRole("heading", { name: "Perbandingan Metode Pembayaran" });
      await expect(comparisonHeading).toBeVisible();

      const comparisonCard = comparisonHeading.locator("xpath=ancestor::div[contains(@class, 'bg-white')][1]");
      await expect(comparisonCard).toBeVisible();

      // Check proportion bar
      const proportionBar = comparisonCard.locator(".shadow-inner");
      await expect(proportionBar).toBeVisible();

      // Check Tunai column
      await expect(comparisonCard.getByText("Tunai (Cash)")).toBeVisible();
      await expect(comparisonCard.locator("text=/Omzet/i").first()).toBeVisible();

      // Check QRIS column
      await expect(comparisonCard.getByText("QRIS Digital")).toBeVisible();

      // Verify compact height of PaymentComparison on desktop (< 175px)
      if (vp.width >= 1024) {
        const compBox = await comparisonCard.boundingBox();
        expect(compBox).not.toBeNull();
        expect(compBox.height).toBeLessThan(175);
      }

      // 4. Navigate to Rekap Penjualan
      await page.goto("/rekap");
      await page.waitForURL((url) => url.pathname === "/rekap");

      // Verify Section 5 "Proporsi Pembayaran: Tunai vs QRIS"
      const rekapPropHeading = page.getByRole("heading", { name: /Proporsi Pembayaran: Tunai vs QRIS/i });
      await expect(rekapPropHeading).toBeVisible();

      const rekapPropCard = rekapPropHeading.locator("xpath=ancestor::div[contains(@class, 'bg-white')][1]");
      await expect(rekapPropCard.getByText("Tunai (Cash)")).toBeVisible();
      await expect(rekapPropCard.getByText("Non-Tunai (QRIS)")).toBeVisible();

      // Verify no horizontal page overflow
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
    });
  }
});
