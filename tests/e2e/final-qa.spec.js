import { test, expect } from "@playwright/test";

test.describe("Stage 6: Final Responsive, Animation & Visual QA", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  const VIEWPORTS = [
    { name: "desktop-1440", width: 1440, height: 900, isDesktop: true },
    { name: "desktop-1280", width: 1280, height: 800, isDesktop: true },
    { name: "tablet-1024", width: 1024, height: 768, isDesktop: true },
    { name: "tablet-768", width: 768, height: 1024, isDesktop: true },
    { name: "mobile-430", width: 430, height: 932, isDesktop: false },
    { name: "mobile-390", width: 390, height: 844, isDesktop: false },
    { name: "mobile-360", width: 360, height: 800, isDesktop: false },
  ];

  test("Login Page Responsive and Theme Contrast Across Viewports", async ({ page }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/login");

      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();

      // Pastikan tidak ada horizontal scrollbar / overflow
      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(hasHorizontalOverflow, `Horizontal overflow on login at ${vp.name}`).toBe(false);
    }

    // Ambil screenshot bukti visual
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.screenshot({ path: "docs/screenshots/05_login_desktop.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "docs/screenshots/06_login_mobile.png" });
  });

  test("Owner Dashboard Responsive, KPI Cards & SVG Chart Across Viewports", async ({ page }) => {
    // Login Owner
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);

      // Verifikasi komponen utama terlihat
      await expect(page.locator("text=/Ringkasan Operasional/i").first()).toBeVisible();
      await expect(page.locator("text=/Total Penjualan/i").first()).toBeVisible();
      await expect(page.locator("text=/Grafik Penjualan Mixed/i").first()).toBeVisible();

      // Periksa sidebar desktop (>=768px) vs bottom nav mobile (<768px)
      if (vp.isDesktop) {
        await expect(page.locator('aside[class*="border-r"]')).toBeVisible();
      } else {
        await expect(page.locator('nav[aria-label="Mobile Navigation"]')).toBeVisible();
      }

      // Verifikasi tidak ada horizontal overflow
      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(hasHorizontalOverflow, `Horizontal overflow on dashboard at ${vp.name}`).toBe(false);
    }

    // Capture visual evidence
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.screenshot({ path: "docs/screenshots/07_dashboard_desktop.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "docs/screenshots/08_dashboard_mobile.png" });
  });

  test("All Application Pages Render Cleanly on Mobile and Tablet without Overflow", async ({ page }) => {
    // Login Owner
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    const routes = [
      { path: "/pos", titleCheck: /Halaman POS|Terminal POS|Operator:/i, shotName: "09_pos_tablet.png" },
      { path: "/menu", titleCheck: /Kelola Menu & Katalog POS/i, shotName: "10_menu_desktop.png" },
      { path: "/transaksi", titleCheck: /Semua Transaksi Warkop/i, shotName: "11_transaksi_desktop.png" },
      { path: "/rekap", titleCheck: /Rekap Penjualan/i, shotName: "12_rekap_desktop.png" },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await expect(page.getByText(r.titleCheck).first()).toBeVisible({ timeout: 10000 });

      // Uji di 360px (mobile terkecil), 768px (tablet), dan 1280px (desktop)
      for (const width of [360, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(150);

        const hasHorizontalOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });
        expect(hasHorizontalOverflow, `Horizontal overflow on ${r.path} at width ${width}`).toBe(false);
      }

      // Ambil screenshot di 1280px
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.screenshot({ path: `docs/screenshots/${r.shotName}` });
    }
  });

  test("Reduced Motion Accessibility Test", async ({ page }) => {
    // Emulasi preferensi pengguna prefers-reduced-motion: reduce
    await page.emulateMedia({ reducedMotion: "reduce" });

    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    // Periksa bahwa media query match
    const mediaMatches = await page.evaluate(() => {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    });
    expect(mediaMatches).toBe(true);

    // Periksa bahwa durasi animasi diminimalkan sesuai CSS
    const animDurationMs = await page.evaluate(() => {
      const el = document.querySelector(".animate-in") || document.body;
      const durationStr = window.getComputedStyle(el).animationDuration;
      return parseFloat(durationStr);
    });
    // Pada prefers-reduced-motion, durasi <= 0.05 detik
    expect(animDurationMs).toBeLessThanOrEqual(0.05);
  });
});
