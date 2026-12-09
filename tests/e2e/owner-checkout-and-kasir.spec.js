import { test, expect } from "@playwright/test";

test.describe("Owner POS Checkout Flow E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("Owner can checkout via POS, record operator identity, and view in transactions", async ({ page }) => {
    // 1. Owner Login
    await page.goto("/login");
    await page.fill('input[type="email"]', "owner@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/");

    // 2. Buka Terminal POS
    await page.goto("/pos");
    await page.waitForURL(/\/pos/);
    await expect(page.locator("text=/Operator:/i")).toBeVisible();

    // 3. Tambahkan menu pertama ke keranjang (dengan toPass untuk memastikan event listener React telah terhidrasi)
    const addBtn = page.getByRole("button", { name: "Tambah Kopi Hitam" });
    await expect(addBtn).toBeVisible({ timeout: 10000 });

    // 4. Buka checkout dari Cart Panel desktop saat keranjang terisi
    const checkoutBtn = page.locator('button:has-text("Lanjut ke Pembayaran")').first();
    await expect(async () => {
      await addBtn.click();
      await expect(checkoutBtn).toBeEnabled({ timeout: 1500 });
    }).toPass({ timeout: 10000 });

    await checkoutBtn.click();

    // 5. Modal Checkout muncul
    const checkoutModal = page.locator('div[role="dialog"]:not([data-nextjs-dialog="true"])').first();
    await expect(checkoutModal).toBeVisible({ timeout: 10000 });

    // Verifikasi identitas kasir/operator di modal checkout mencantumkan Owner
    await expect(checkoutModal.locator("text=/Owner 1/i")).toBeVisible();

    // 6. Klik tombol quick cash uang pas
    const quickCashBtn = checkoutModal.locator('button:has-text("Uang Pas")').first();
    await expect(quickCashBtn).toBeVisible({ timeout: 5000 });
    await quickCashBtn.click();

    // Klik tombol konfirmasi & bayar
    const confirmPayBtn = checkoutModal.locator('button:has-text("Konfirmasi & Bayar")').first();
    await expect(confirmPayBtn).toBeEnabled({ timeout: 5000 });
    await confirmPayBtn.click();

    // 7. Modal Struk Digital muncul
    await expect(page.locator("text=/Transaksi Berhasil/i").first()).toBeVisible({ timeout: 15000 });
    // Verifikasi nama operator Owner di struk
    await expect(page.getByText("Owner 1").first()).toBeVisible();

    // Tutup struk dengan tombol Transaksi Baru
    const newTrxBtn = page.locator('button:has-text("Transaksi Baru")').first();
    await expect(newTrxBtn).toBeVisible();
    await newTrxBtn.click();

    // 8. Buka Semua Transaksi dan pastikan transaksi Owner tercatat
    const sidebar = page.locator('aside[class*="border-r"]');
    await sidebar.locator('a[href="/transaksi"]').click();
    await page.waitForURL(/\/transaksi/);
    await expect(page.locator("text=/Semua Transaksi Warkop/i")).toBeVisible();

    // Baris teratas tabel harus menampilkan Operator: Owner 1
    const firstRowOperator = page.locator("tbody tr").first().locator("text=/Owner 1/i");
    await expect(firstRowOperator).toBeVisible();
  });
});
