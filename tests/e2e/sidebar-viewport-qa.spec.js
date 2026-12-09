import { test, expect } from "@playwright/test";

const OWNER_EMAIL = "owner@test.com";
const PASSWORD = "password123";

const VIEWPORTS = [
  { name: "Full HD Desktop", width: 1920, height: 1080, isDesktop: true },
  { name: "MacBook Laptop", width: 1440, height: 900, isDesktop: true },
  { name: "Standard Laptop", width: 1366, height: 768, isDesktop: true },
  { name: "HD Laptop", width: 1280, height: 720, isDesktop: true },
  { name: "Small Laptop / Tablet Landscape", width: 1024, height: 768, isDesktop: true },
  { name: "Tablet Portrait", width: 768, height: 1024, isDesktop: true },
  { name: "Mobile Phone", width: 390, height: 844, isDesktop: false },
];

test.describe("Sidebar Fixed & Responsive QA across Viewports", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  for (const vp of VIEWPORTS) {
    test(`Viewport ${vp.name} (${vp.width}x${vp.height}): Sidebar layout & behavior`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. Login as Owner
      await page.goto("/login");
      await page.fill('input[type="email"]', OWNER_EMAIL);
      await page.fill('input[type="password"]', PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === "/");

      if (vp.isDesktop) {
        // Desktop / Tablet Landscape: Sidebar must be fixed
        const sidebar = page.locator("aside");
        await expect(sidebar).toBeVisible();

        // Check CSS position is fixed
        const position = await sidebar.evaluate((el) => window.getComputedStyle(el).position);
        expect(position).toBe("fixed");

        // Check bounding box
        const box = await sidebar.boundingBox();
        expect(box).not.toBeNull();
        expect(box.x).toBe(0);
        expect(Math.round(box.width)).toBe(240);

        // Check critical sidebar elements (strictly 4 items for owner in exact order)
        await expect(sidebar.getByText("Warkop NR")).toBeVisible();
        const ownerNavHrefs = await sidebar.locator("nav a").evaluateAll((links) =>
          links.map((el) => el.getAttribute("href"))
        );
        expect(ownerNavHrefs).toEqual(["/", "/menu", "/rekap", "/transaksi"]);
        await expect(sidebar.getByRole("link", { name: /Dashboard/i })).toBeVisible();
        await expect(sidebar.getByRole("link", { name: /Kelola Menu/i })).toBeVisible();
        await expect(sidebar.getByRole("link", { name: /Rekap/i })).toBeVisible();
        await expect(sidebar.getByRole("link", { name: /Semua Transaksi/i })).toBeVisible();
        await expect(sidebar.locator('a[href="/pos"]')).toHaveCount(0);
        await expect(sidebar.locator('a[href="/kasir"]')).toHaveCount(0);
        await expect(sidebar.getByText("Owner", { exact: true })).toBeVisible();
        await expect(sidebar.getByRole("button", { name: /Keluar/i })).toBeVisible();

        // Scroll page down and verify sidebar top remains 0
        await page.evaluate(() => window.scrollTo(0, 500));
        await page.waitForTimeout(200);

        const boxAfterScroll = await sidebar.boundingBox();
        expect(boxAfterScroll.y).toBe(0);

        // Verify main content is offset by padding-left so it does not overlap
        const mainWrapper = page.locator("div.md\\:pl-\\[240px\\]");
        await expect(mainWrapper).toBeVisible();
      } else {
        // Mobile view: Desktop sidebar hidden, bottom nav visible
        const sidebar = page.locator("aside");
        await expect(sidebar).toBeHidden();

        const bottomNav = page.locator("nav.fixed.bottom-0");
        await expect(bottomNav).toBeVisible();
      }
    });
  }
});
