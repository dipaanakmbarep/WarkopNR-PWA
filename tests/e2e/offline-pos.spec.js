import { test, expect } from "@playwright/test";

test.describe("Stage 3B: Offline-First POS & Sync Queue E2E", () => {
  test.skip(
    process.env.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC !== "true",
    "Offline-Sync UI disembunyikan secara default oleh feature flag ENABLE_OFFLINE_SYNC"
  );

  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test("Offline Cash Checkout, Thermal Receipt Badge, QRIS Disabled, and Queue Persistence", async ({ page, context }) => {
    // 1. Kasir Login saat online
    await page.goto("/login");
    await page.fill('input[type="email"]', "kasir@test.com");
    await page.fill('input[type="password"]', "password123");
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/pos/, { timeout: 15000 });
    expect(page.url()).toContain("/pos");

    // Pastikan halaman POS dan katalog termuat
    await expect(page.locator("text=/Kasir 1/i").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=/Warkop NR/i").first()).toBeVisible();

    // 2. Filter menu "Es Teh" yang tersedia (stok = 34)
    const searchInput = page.getByPlaceholder(/Cari menu warkop/i);
    await searchInput.fill("Es Teh");

    // Pastikan tombol tambah Es Teh muncul dan katalog terhidrasi
    const addBtn = page.getByRole("button", { name: /Tambah Es Teh/i }).first();
    await expect(addBtn).toBeVisible({ timeout: 10000 });

    // 3. Simulasikan Perangkat Menjadi Offline
    await context.setOffline(true);

    // Verifikasi banner / badge offline muncul di POS
    await expect(page.locator("text=/Offline|Wi-Fi Terhubung/i").first()).toBeVisible({ timeout: 5000 });

    // 4. Tambahkan menu ke keranjang
    const checkoutBtn = page.locator('button:has-text("Lanjut ke Pembayaran")').first();
    await expect(async () => {
      await addBtn.click();
      // Tangani VariantModal jika menu memiliki varian
      const variantModal = page.locator('div[role="dialog"]').filter({ hasText: /Pilih Varian Menu/i });
      if (await variantModal.isVisible({ timeout: 1000 }).catch(() => false)) {
        await variantModal.locator('button:has-text("Pilih Varian"), button:has-text("Tambah ke Keranjang")').last().click();
      }
      await expect(checkoutBtn).toBeEnabled({ timeout: 1500 });
    }).toPass({ timeout: 10000 });

    // 4. Buka Modal Pembayaran (Checkout)
    await checkoutBtn.click();

    const checkoutModal = page.locator('div[role="dialog"]').filter({ hasText: /Checkout Pembayaran/i });
    await expect(checkoutModal).toBeVisible({ timeout: 5000 });

    // 5. Verifikasi Metode QRIS dinonaktifkan dalam mode offline
    const qrisBtn = checkoutModal.locator('button:has-text("QRIS")');
    await expect(qrisBtn).toBeDisabled();
    await expect(qrisBtn).toHaveText(/Online Only/i);

    // 6. Pilih Metode Tunai & Konfirmasi Pembayaran Offline
    const cashBtn = checkoutModal.locator('button:has-text("Tunai (Cash)")');
    await expect(cashBtn).toBeVisible();

    const bayarBtn = checkoutModal.locator('button:has-text("Simpan Transaksi Offline")');
    await expect(bayarBtn).toBeEnabled();
    await bayarBtn.click();

    // 7. Verifikasi Modal Struk Thermal Muncul
    const receiptModal = page.locator('div[role="dialog"]').filter({ hasText: /WARKOP NR/i });
    await expect(receiptModal).toBeVisible({ timeout: 8000 });

    // 8. Verifikasi Badge dan Keterangan Resmi: "BELUM TERSINKRONISASI"
    await expect(receiptModal.locator("text=/BELUM TERSINKRONISASI/i").first()).toBeVisible();

    // Tutup Struk dengan tombol "Transaksi Baru"
    await receiptModal.locator('button:has-text("Transaksi Baru")').click();
    await expect(receiptModal).toHaveCount(0);

    // 9. Buka Modal Antrean & Sinkronisasi POS
    const queueTrigger = page.getByRole("button", { name: /Antrean Sync/i });
    await expect(queueTrigger).toBeVisible({ timeout: 5000 });
    await queueTrigger.click();

    const syncModal = page.locator('div[role="dialog"]').filter({ hasText: /Antrean & Sinkronisasi POS/i });
    await expect(syncModal).toBeVisible({ timeout: 5000 });

    // 10. Verifikasi transaksi offline tersimpan dalam antrean lokal
    await expect(syncModal.locator("text=/Menunggu:/i")).toBeVisible();
    await expect(syncModal.locator("text=/BELUM TERSINKRONISASI/i").first()).toBeVisible();

    // 11. Tutup modal antrean
    await syncModal.locator('button:has-text("Tutup")').click();
    await expect(syncModal).toHaveCount(0);

    // 12. Kembalikan koneksi online
    await context.setOffline(false);
  });
});
