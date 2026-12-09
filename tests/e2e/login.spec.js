import { test, expect } from "@playwright/test";

test.describe("Login Page & Form Validation E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/login");
  });

  test("renders login form and essential branding properly", async ({ page }) => {
    await expect(page).toHaveTitle(/Warkop NR/i, { timeout: 15000 });
    const emailInput = page.locator('input[type="email"], input[name="email"]');
    await expect(emailInput).toBeVisible({ timeout: 15000 });
    const passwordInput = page.locator('input[type="password"], input[name="password"]');
    await expect(passwordInput).toBeVisible();
    const submitBtn = page.locator('button[type="submit"]');
    await expect(submitBtn).toBeVisible();
  });

  test("triggers client HTML5 validation when submitting empty fields", async ({ page }) => {
    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.click();

    const emailInput = page.locator('input[type="email"], input[name="email"]');
    // Cek apakah email input dalam state invalid (required)
    const isRequired = await emailInput.getAttribute("required");
    expect(isRequired !== null).toBe(true);
  });

  test("displays error feedback on invalid credential submission", async ({ page }) => {
    const emailInput = page.locator('input[type="email"], input[name="email"]');
    const passwordInput = page.locator('input[type="password"], input[name="password"]');
    const submitBtn = page.locator('button[type="submit"]');

    await emailInput.fill("unregistered_user@warkopnr.test");
    await passwordInput.fill("wrongpassword123");
    await submitBtn.click();

    // Tunggu respons server action (pesan error muncul di layar)
    const errorNotice = page.locator('text=/salah|gagal|tidak/i').first();
    await expect(errorNotice).toBeVisible({ timeout: 10000 });
  });

  test("security check: page source does not leak service role keys or sensitive secrets", async ({ page }) => {
    const content = await page.content();
    expect(content.includes("SUPABASE_SERVICE_ROLE_KEY")).toBe(false);
    expect(content.includes("service_role")).toBe(false);
  });
});
