/**
 * File ini dibuat untuk: Mengambil dan mengagregasi metrik penjualan dashboard utama secara efisien dari database.
 * Hubungan modul: Dipanggil oleh halaman Dashboard Owner (src/app/(authenticated)/page.js) dengan kueri tabel public.transactions.
 */

import { createClient } from "@/lib/supabase/server";
import { logAppError } from "@/lib/utils/logger";

/**
 * Mengambil data dashboard yang telah dioptimalkan secara arsitektural:
 * 1. Memisahkan kueri 5 transaksi terakhir (.limit(5)) dari kalkulasi statistik agregat.
 * 2. Hanya mengambil kolom numerik esensial ('total_amount, payment_method') untuk statistik agregat.
 * 3. Mendukung pagination chunking aman (batch 1.000 baris) untuk mengatasi batas default PostgREST,
 *    sehingga akurasi kalkulasi omzet kasir/owner tetap 100% presisi tanpa memuat payload data teks berlebih.
 * 4. Mematuhi Row Level Security (RLS) PostgreSQL:
 *    - Kasir hanya membaca data miliknya.
 *    - Owner membaca data seluruh warkop.
 *
 * @returns {Promise<{ data: object | null, error: string | null }>}
 */
export async function getDashboardData() {
  const supabase = await createClient();

  try {
    // 1. Kueri 5 Transaksi Terbaru (Query Terpisah Ber-Limit 5)
    const recentQueryPromise = supabase
      .from("transactions")
      .select("id, transaction_code, profile_id, transaction_time, total_amount, payment_method")
      .order("transaction_time", { ascending: false })
      .limit(5);

    // 2. Kueri Statistik Agregasi Batch Pertama (Hanya 2 kolom numerik & count exact berurutan deterministik)
    const PAGE_SIZE = 1000;
    const firstStatsPromise = supabase
      .from("transactions")
      .select("total_amount, payment_method", { count: "exact" })
      .order("id", { ascending: true })
      .range(0, PAGE_SIZE - 1);

    // Jalankan kedua kueri secara paralel untuk efisiensi latensi TTFB
    const [recentRes, firstStatsRes] = await Promise.all([
      recentQueryPromise,
      firstStatsPromise,
    ]);

    if (recentRes.error) {
      logAppError("services/dashboard/getDashboardData", recentRes.error, "Periksa query recentTransactions.");
      return { data: null, error: `Gagal memuat transaksi terbaru: ${recentRes.error.message}` };
    }

    if (firstStatsRes.error) {
      logAppError("services/dashboard/getDashboardData", firstStatsRes.error, "Periksa query agregat transactions.");
      return { data: null, error: `Gagal memuat metrik transaksi: ${firstStatsRes.error.message}` };
    }

    const recentTransactions = Array.isArray(recentRes.data) ? recentRes.data : [];
    const totalCount = typeof firstStatsRes.count === "number" ? firstStatsRes.count : (firstStatsRes.data?.length || 0);

    let allStatsRows = Array.isArray(firstStatsRes.data) ? [...firstStatsRes.data] : [];

    // 3. Pagination Chunking jika total transaksi melebihi batas 1.000 baris Supabase
    if (totalCount > PAGE_SIZE) {
      const additionalPagesNeeded = Math.ceil((totalCount - PAGE_SIZE) / PAGE_SIZE);
      const remainingPagePromises = [];

      for (let page = 1; page <= additionalPagesNeeded; page++) {
        const from = page * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;
        remainingPagePromises.push(
          supabase
            .from("transactions")
            .select("total_amount, payment_method")
            .order("id", { ascending: true })
            .range(from, to)
        );
      }

      const remainingResults = await Promise.all(remainingPagePromises);
      for (const pageRes of remainingResults) {
        if (!pageRes.error && Array.isArray(pageRes.data)) {
          allStatsRows.push(...pageRes.data);
        }
      }
    }

    // 4. Kalkulasi Metrik Agregat Secara Presisi
    let totalRevenue = 0;
    let cashCount = 0;
    let cashRevenue = 0;
    let qrisCount = 0;
    let qrisRevenue = 0;

    for (const row of allStatsRows) {
      const amount = Number(row.total_amount) || 0;
      totalRevenue += amount;

      if (row.payment_method === "tunai") {
        cashCount++;
        cashRevenue += amount;
      } else if (row.payment_method === "qris") {
        qrisCount++;
        qrisRevenue += amount;
      }
    }

    return {
      data: {
        totalCount,
        totalRevenue,
        cashCount,
        cashRevenue,
        qrisCount,
        qrisRevenue,
        recentTransactions,
      },
      error: null,
    };
  } catch (err) {
    logAppError("services/dashboard/getDashboardData", err, "Pastikan Supabase aktif dan RLS valid.");
    return { data: null, error: err?.message || "Terjadi kesalahan internal saat memuat dashboard." };
  }
}
