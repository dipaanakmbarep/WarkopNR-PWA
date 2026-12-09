import { test, expect } from "@playwright/test";

test.describe("Admin Menu Management & RBAC Flow E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("Cashier is denied access to /menu and redirected to /pos", async ({ page }) => {
    // 1. Kasir Login
    await page.goto("/login");
    await page.fill('input[type="email"]', "kasir@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');

    // 2. Redirect ke /pos
    await page.waitForURL(/\/pos/, { timeout: 15000 });
    expect(page.url()).toContain("/pos");

    // 3. Pastikan menu sidebar kasir tidak memiliki link /menu
    const sidebar = page.locator('aside[class*="border-r"]');
    await expect(sidebar.locator('a[href="/menu"]')).toHaveCount(0);

    // 4. Kasir mencoba mengakses /menu secara paksa via URL
    await page.goto("/menu");
    await page.waitForURL(/\/pos/, { timeout: 15000 });
    expect(page.url()).toContain("/pos");
  });

  test("Owner can access /menu, view statistics, search, filter categories, and open modals", async ({ page }) => {
    // 1. Owner Login
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });

    // 2. Akses Kelola Menu dari Sidebar
    const sidebar = page.locator('aside[class*="border-r"]');
    const menuLink = sidebar.locator('a[href="/menu"]');
    await expect(menuLink).toBeVisible();
    await menuLink.click();

    await page.waitForURL(/\/menu/, { timeout: 15000 });
    expect(page.url()).toContain("/menu");

    // 3. Verifikasi Header dan Summary Cards
    await expect(page.locator("h1:has-text('Kelola Menu & Katalog POS')")).toBeVisible();
    await expect(page.locator("text=Semua Menu")).toBeVisible();
    await expect(page.locator("text=Menu Aktif (POS)")).toBeVisible();

    // Verifikasi total awal 60 menu cards
    await expect(page.locator('[data-testid="menu-card"]')).toHaveCount(60);

    // 4. Verifikasi Filter Kategori Kopi (12 menu: 9 resmi + 3 legacy)
    const kopiFilterBtn = page.locator("button:has-text('Kopi')").first();
    await kopiFilterBtn.click();
    await expect(page.locator('[data-testid="menu-card"]')).toHaveCount(12);
    await expect(page.locator("text=Robusta NR").first()).toBeVisible();

    // Kembalikan filter ke Semua Kategori (60 menu)
    await page.locator("button:has-text('Semua Kategori')").click();
    await expect(page.locator('[data-testid="menu-card"]')).toHaveCount(60);

    // 5. Test Pencarian Menu & Fitur Edit Penuh Produk
    const searchInput = page.locator('input[placeholder*="Cari menu"]');
    await searchInput.fill("Es Teh");
    const esTehCard = page.locator('[data-testid="menu-card"]').first();
    await expect(page.locator('[data-testid="menu-card"]')).toHaveCount(1);
    await expect(esTehCard).toContainText("Es Teh");

    // Buka modal Edit Menu dan verifikasi seluruh field terisi
    await esTehCard.getByRole("button", { name: /Edit menu Es Teh/i }).click();
    await expect(page.getByRole("heading", { name: "Edit Menu" })).toBeVisible();
    await expect(page.locator("#menu-name-input")).toHaveValue("Es Teh");
    await expect(page.locator("#menu-category-select")).toHaveValue("minuman_es");
    await expect(page.locator("#menu-price-input")).not.toHaveValue("");
    await expect(page.locator("#menu-stock-input")).not.toHaveValue("");
    await expect(page.locator("#menu-active-checkbox")).toBeChecked();

    // Ubah deskripsi, simpan, verifikasi UI langsung ter-update, lalu kembalikan data awal
    const descInput = page.locator("#menu-description-input");
    const originalDesc = await descInput.inputValue();
    const tempDesc = "Es teh manis segar uji edit";
    await descInput.fill(tempDesc);
    await page.getByRole("button", { name: "Simpan Perubahan" }).click();
    await expect(page.getByRole("heading", { name: "Edit Menu" })).not.toBeVisible();
    await expect(esTehCard).toContainText(tempDesc);

    // Restore deskripsi semula agar database lokal tetap bersih
    await esTehCard.getByRole("button", { name: /Edit menu Es Teh/i }).click();
    await expect(page.getByRole("heading", { name: "Edit Menu" })).toBeVisible();
    await page.locator("#menu-description-input").fill(originalDesc);
    await page.getByRole("button", { name: "Simpan Perubahan" }).click();
    await expect(page.getByRole("heading", { name: "Edit Menu" })).not.toBeVisible();

    // Reset pencarian
    await searchInput.fill("");
    await expect(page.locator('[data-testid="menu-card"]')).toHaveCount(60);

    // 6. Test Modal Panduan Sistem dari AppHeader
    await page.getByRole("button", { name: "Buka Panduan Sistem" }).click();
    await expect(page.locator("h2#help-guide-title")).toContainText("Panduan Operasional Warkop NR");
    await expect(page.getByText("Kelola Menu (/menu)")).toBeVisible();
    await page.getByRole("button", { name: "Mengerti" }).click();
    await expect(page.locator("h2#help-guide-title")).not.toBeVisible();

    // 7. Test Modal Tambah Menu
    const addMenuBtn = page.getByRole("button", { name: "Tambah Menu Baru" });
    await expect(addMenuBtn).toBeVisible();
    await addMenuBtn.click();

    // Verifikasi modal terbuka
    await expect(page.getByRole("heading", { name: "Tambah Menu Baru" })).toBeVisible();
    await expect(page.locator('input[placeholder*="Contoh: Kopi Susu Aren"]')).toBeVisible();

    // Tutup modal
    const closeBtn = page.getByRole("button", { name: "Batal" });
    await closeBtn.click();
    await expect(page.getByRole("heading", { name: "Tambah Menu Baru" })).not.toBeVisible();

    // 8. Test Modal Kelola Varian pada menu yang memiliki varian
    const variantBtn = page.locator('button:has-text("Kelola Varian")').first();
    await expect(variantBtn).toBeVisible();
    await variantBtn.click();

    // Verifikasi modal varian muncul
    const variantModalTitle = page.locator("h3#variant-modal-title");
    await expect(variantModalTitle).toBeVisible();
    await expect(variantModalTitle).toContainText("Kelola Varian:");
    await expect(page.locator('input[placeholder*="Nama varian"]')).toBeVisible();

    // Tutup modal varian
    const closeVariantBtn = page.locator('button[aria-label="Tutup modal varian"]');
    await closeVariantBtn.click();
    await expect(variantModalTitle).not.toBeVisible();
  });
});
