import { test, expect } from "@playwright/test";

test.describe("Global App Splash Screen Entry Gate E2E", () => {
  test("displays splash first on /login for fresh session, unmounts cleanly, and unlocks form", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/login");

    // 1. Splash screen harus muncul paling awal di viewport
    const splash = page.getByTestId("global-splash-screen");
    await expect(splash).toBeVisible();

    // 2. Setelah durasi (~2.6s + 450ms keluar), splash wajib unmount dan tidak menghalangi form
    await expect(splash).toBeHidden({ timeout: 6000 });

    const doneFlag = await page.evaluate(() => window.sessionStorage.getItem("warkopnr_app_splash_done"));
    expect(doneFlag).toBe("1");

    const bodyOverflow = await page.evaluate(() => document.body.style.overflow);
    expect(bodyOverflow).not.toBe("hidden");

    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
    await emailInput.fill("owner@test.com");
    await expect(emailInput).toHaveValue("owner@test.com");
  });

  test("displays splash first on new tab when already logged in, supports skip, and does not repeat on same-tab navigation", async ({
    page,
    context,
  }) => {
    await context.clearCookies();

    // 1. Login sebagai Owner pada tab pertama
    await page.goto("/login");
    await page.getByRole("button", { name: "Lewati" }).click();
    await expect(page.getByTestId("global-splash-screen")).toBeHidden({ timeout: 3000 });

    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    // 2. Buka tab baru dengan cookie sesi aktif namun sessionStorage tab kosong -> wajib muncul splash paling awal
    const newTab = await context.newPage();
    await newTab.goto("/");

    const newTabSplash = newTab.getByTestId("global-splash-screen");
    await expect(newTabSplash).toBeVisible();

    // Klik tombol "Lewati" untuk membuka Dashboard
    await newTab.getByRole("button", { name: "Lewati" }).click();
    await expect(newTabSplash).toBeHidden({ timeout: 2000 });

    const newTabFlag = await newTab.evaluate(() => window.sessionStorage.getItem("warkopnr_app_splash_done"));
    expect(newTabFlag).toBe("1");

    const bodyOverflow = await newTab.evaluate(() => document.body.style.overflow);
    expect(bodyOverflow).not.toBe("hidden");

    await expect(newTab.getByText(/Ringkasan Operasional/i).first()).toBeVisible();

    // 3. Navigasi internal dalam tab yang sama tidak boleh memunculkan splash lagi
    const desktopMenuLink = newTab.locator('aside nav a[href="/menu"]');
    await expect(desktopMenuLink).toBeVisible();
    await desktopMenuLink.click();
    await newTab.waitForURL(/\/menu/);

    await expect(newTab.getByTestId("global-splash-screen")).toHaveCount(0);
    await newTab.close();
  });
});
