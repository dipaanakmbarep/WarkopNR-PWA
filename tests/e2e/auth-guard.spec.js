import { test, expect } from "@playwright/test";

test.describe("Auth Guard & Route Protection E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("redirects unauthenticated visitor from /pos to /login", async ({ page }) => {
    await page.goto("/pos");
    // Proxy/middleware harus mengarahkan ke /login
    await page.waitForURL(/\/login/);
    expect(page.url()).toContain("/login");
  });

  test("redirects unauthenticated visitor from / to /login", async ({ page }) => {
    await page.goto("/");
    await page.waitForURL(/\/login/);
    expect(page.url()).toContain("/login");
  });
});

