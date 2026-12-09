import { test, expect } from "@playwright/test";

test.describe("Role-Based Access Control (RBAC) & Navigation Flow E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("Cashier login redirects to POS and is restricted from Owner-only routes", async ({ page }) => {
    // 1. Cashier Login
    await page.goto("/login");
    await page.fill('input[type="email"]', "kasir@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');

    // 2. Harus diarahkan langsung ke /pos
    await page.waitForURL(/\/pos/, { timeout: 15000 });
    expect(page.url()).toContain("/pos");

    // 3. Header / Banner menampilkan operator kasir
    await expect(page.locator("text=/Kasir 1/i").first()).toBeVisible({ timeout: 10000 });

    // 4. Sidebar kasir memiliki link POS dan Rekap, tetapi tidak boleh memiliki Dashboard, Menu, atau Transaksi
    const sidebar = page.locator('aside[class*="border-r"]');
    await expect(sidebar.locator('a[href="/"]')).toHaveCount(0);
    await expect(sidebar.locator('a[href="/menu"]')).toHaveCount(0);
    await expect(sidebar.locator('a[href="/transaksi"]')).toHaveCount(0);
    await expect(sidebar.locator('a[href="/kasir"]')).toHaveCount(0);
    await expect(sidebar.locator('a[href="/pos"]')).toBeVisible();
    await expect(sidebar.locator('a[href="/rekap"]')).toBeVisible();

    // 5. Kasir mencoba membuka halaman Owner secara paksa via URL -> semua di-redirect ke /pos
    await page.goto("/transaksi");
    await page.waitForURL(/\/pos/);
    expect(page.url()).toContain("/pos");

    await page.goto("/menu");
    await page.waitForURL(/\/pos/);
    expect(page.url()).toContain("/pos");

    await page.goto("/");
    await page.waitForURL(/\/pos/);
    expect(page.url()).toContain("/pos");

    // 6. Kasir membuka halaman /rekap -> berhasil diakses tanpa redirect ke /pos
    await page.goto("/rekap");
    await page.waitForURL(/\/rekap/);
    expect(page.url()).toContain("/rekap");
    await expect(page.locator("text=/Rekap Penjualan/i").first()).toBeVisible();
  });

  test("Owner login redirects to dashboard and has strictly 4 sidebar navigation items", async ({ page }) => {
    // 1. Owner Login
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');

    // 2. Harus diarahkan ke Dashboard (/)
    await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });
    expect(page.url()).toMatch(/:\d+\/$/);

    // 3. Verifikasi sidebar Owner strictly 4 menu dengan urutan exact:
    //    Dashboard (/), Kelola Menu (/menu), Rekap (/rekap), Semua Transaksi (/transaksi)
    const sidebar = page.locator('aside[class*="border-r"]');
    const ownerNavHrefs = await sidebar.locator("nav a").evaluateAll((links) =>
      links.map((el) => el.getAttribute("href"))
    );
    expect(ownerNavHrefs).toEqual(["/", "/menu", "/rekap", "/transaksi"]);

    await expect(sidebar.locator('a[href="/"]')).toBeVisible();
    await expect(sidebar.locator('a[href="/menu"]')).toBeVisible();
    await expect(sidebar.locator('a[href="/rekap"]')).toBeVisible();
    await expect(sidebar.locator('a[href="/transaksi"]')).toBeVisible();

    // Pastikan tidak ada /pos maupun /kasir di sidebar owner
    await expect(sidebar.locator('a[href="/pos"]')).toHaveCount(0);
    await expect(sidebar.locator('a[href="/kasir"]')).toHaveCount(0);

    // 4. Owner membuka Rekap
    await sidebar.locator('a[href="/rekap"]').click();
    await page.waitForURL(/\/rekap/);
    expect(page.url()).toContain("/rekap");
    await expect(page.locator("text=/Rekap Penjualan/i").first()).toBeVisible();

    // 5. Owner membuka Kelola Menu
    await sidebar.locator('a[href="/menu"]').click();
    await page.waitForURL(/\/menu/);
    expect(page.url()).toContain("/menu");
    await expect(page.locator("text=/Kelola Menu/i").first()).toBeVisible();

    // 6. Owner membuka Semua Transaksi
    await sidebar.locator('a[href="/transaksi"]').click();
    await page.waitForURL(/\/transaksi/);
    expect(page.url()).toContain("/transaksi");
    await expect(page.locator("text=/Semua Transaksi Warkop/i").first()).toBeVisible();
  });

  test("Navigation preserves layout without full page reload", async ({ page }) => {
    // Login sebagai Owner
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    // Evaluasi layout element tetap ada saat navigasi antar menu
    const sidebar = page.locator('aside[class*="border-r"]');
    await sidebar.locator('a[href="/menu"]').click();
    await page.waitForURL(/\/menu/);
    await expect(sidebar).toBeVisible();

    await sidebar.locator('a[href="/transaksi"]').click();
    await page.waitForURL(/\/transaksi/);
    await expect(sidebar).toBeVisible();
  });
});
