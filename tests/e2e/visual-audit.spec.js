import { test, expect } from "@playwright/test";

test.describe("Stage 3A Visual Audit & Screenshot Capture", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("Capture visual inspection screenshots for Stage 3A Core POS", async ({ page }) => {
    // 1. Mock Supabase REST menus endpoint agar menu bervarian memiliki stok visual untuk audit modal
    // (DATABASE ASLI TETAP 100% UNTOUCHED)
    await page.route("**/rest/v1/menus*", async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      if (Array.isArray(json)) {
        const mocked = json.map((m) => (m.name === "Beng-Beng" ? { ...m, stock: 15 } : m));
        await route.fulfill({ response, json: mocked });
      } else {
        await route.continue();
      }
    });

    // 2. Set Desktop Viewport
    await page.setViewportSize({ width: 1280, height: 800 });

    // 3. Login Kasir
    await page.goto("/login");
    await page.fill('input[type="email"]', "kasir@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/pos/);
    await expect(page.locator("text=/Operator:/i")).toBeVisible();

    // Tunggu katalog menu tampil stabil
    const addBtn = page.getByRole("button", { name: /Tambah|Pilih Varian/i }).first();
    await expect(addBtn).toBeVisible({ timeout: 10000 });

    // Screenshot 1: POS Desktop Layout
    await page.screenshot({ path: "docs/screenshots/01_pos_desktop.png" });

    // 4. Buka Modal Varian untuk Beng-Beng
    const variantBtn = page.getByRole("button", { name: "Tambah Beng-Beng" });
    await variantBtn.scrollIntoViewIfNeeded();
    await variantBtn.click();

    // Modal Varian muncul
    const variantModal = page.locator('div[role="dialog"]');
    await expect(variantModal).toBeVisible({ timeout: 5000 });

    // Isi catatan untuk visualisasi character counter (maks 150)
    const notesInput = variantModal.locator('textarea[id="variant-notes-input"]');
    await notesInput.fill("Kurang manis, es batu dipisah, jangan terlalu kental ya mas");

    // Screenshot 3: Variant Modal dengan Radio Variasi & Catatan
    await page.screenshot({ path: "docs/screenshots/03_variant_modal.png" });

    // Tutup modal varian dengan tombol Batal
    await variantModal.locator('button:has-text("Batal")').click();
    await expect(variantModal).not.toBeVisible();

    // 5. Tambahkan Es Teh (stok aktif di DB) ke keranjang untuk mengaktifkan checkout
    const esTehBtn = page.getByRole("button", { name: /Tambah Es Teh/i }).first();
    await esTehBtn.scrollIntoViewIfNeeded();
    await esTehBtn.click();

    // 6. Buka Checkout Modal dari panel desktop
    const checkoutBtn = page.locator('button:has-text("Lanjut ke Pembayaran")').first();
    await expect(checkoutBtn).toBeEnabled({ timeout: 5000 });
    await checkoutBtn.click();

    const checkoutModal = page.locator('div[role="dialog"]');
    await expect(checkoutModal).toBeVisible({ timeout: 5000 });

    // Screenshot 4: Checkout Modal dengan Ringkasan & Quick Cash
    await page.screenshot({ path: "docs/screenshots/04_checkout_modal.png" });

    // Tutup checkout modal tanpa bayar (TIDAK MEMBUAT TRANSAKSI BARU)
    const closeBtn = checkoutModal.getByRole("button", { name: /Batal|Tutup/i }).first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    }

    // 6. Screenshot 2: POS Mobile Viewport (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: "docs/screenshots/02_pos_mobile.png" });
  });
});
