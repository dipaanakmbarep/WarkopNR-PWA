"use server";

/**
 * File ini dibuat untuk: Menyediakan Server Actions untuk mengaudit daftar seluruh transaksi dan menghasilkan Signed URL bukti QRIS privat.
 * Hubungan modul: Dipanggil oleh halaman /transaksi dan komponen TransactionsView (khusus Owner) terhadap tabel transactions dan bucket qris-proofs.
 */

import { createClient } from "@/lib/supabase/server";
import { logRuntimeWarn, logAppError } from "@/lib/utils/logger";

/**
 * Mengambil riwayat transaksi untuk panel manajemen transaksi Owner.
 * Mendukung filter rentang tanggal (WIB / Asia/Jakarta, UTC+7).
 *
 * @param {object} [options]
 * @param {string} [options.startDate] Format YYYY-MM-DD
 * @param {string} [options.endDate] Format YYYY-MM-DD
 * @returns {Promise<{ data: Array<object> | null, error: string | null }>}
 */
export async function getAllTransactions(options = {}) {
  const { startDate, endDate } = options || {};
  const supabase = await createClient();

  try {
    let query = supabase
      .from("transactions")
      .select(`
        id,
        transaction_code,
        profile_id,
        transaction_time,
        total_amount,
        payment_method,
        cash_received,
        change,
        qris_image_path,
        transaction_items (
          id,
          menu_id,
          menu_name_snapshot,
          variant_name_snapshot,
          notes,
          unit_price,
          quantity,
          subtotal
        ),
        profiles:profile_id (
          display_name,
          role
        )
      `)
      .order("transaction_time", { ascending: false });

    // Normalisasi rentang tanggal jika terbalik (startDate > endDate)
    let effStart = startDate;
    let effEnd = endDate;
    if (startDate && endDate && startDate > endDate) {
      effStart = endDate;
      effEnd = startDate;
    }

    if (effStart && /^\d{4}-\d{2}-\d{2}$/.test(effStart)) {
      const startIso = `${effStart}T00:00:00.000+07:00`;
      query = query.gte("transaction_time", startIso);
    }

    if (effEnd && /^\d{4}-\d{2}-\d{2}$/.test(effEnd)) {
      const endIso = `${effEnd}T23:59:59.999+07:00`;
      query = query.lte("transaction_time", endIso);
    }

    const { data, error } = await query;

    if (error) {
      logAppError("actions/transaction/getAllTransactions", error, "Periksa koneksi database dan RLS transactions.");
      return { data: null, error: `Gagal memuat daftar transaksi: ${error.message}` };
    }

    return { data: Array.isArray(data) ? data : [], error: null };
  } catch (err) {
    logAppError("actions/transaction/getAllTransactions", err, "Coba muat ulang halaman /transaksi.");
    return { data: null, error: err?.message || "Terjadi kesalahan saat memuat transaksi." };
  }
}

/**
 * Server Action untuk menghasilkan Signed URL sementara (5 menit)
 * guna melihat bukti QRIS dari private bucket 'qris-proofs'.
 * Hanya Owner yang berhak mengakses fungsi ini.
 *
 * @param {string} imagePath Path gambar di bucket qris-proofs
 * @returns {Promise<{ success: boolean, signedUrl?: string, error?: string }>}
 */
export async function getQrisProofUrlAction(imagePath) {
  try {
    if (!imagePath || typeof imagePath !== "string") {
      return { success: false, error: "Path gambar bukti QRIS tidak valid." };
    }

    const supabase = await createClient();

    // 1. Verifikasi Autentikasi Pengguna
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Sesi telah berakhir. Silakan login kembali." };
    }

    // 2. Verifikasi Role Owner
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "owner") {
      return {
        success: false,
        error: "Akses ditolak: Hanya Owner yang dapat mengakses bukti pembayaran QRIS.",
      };
    }

    // 3. Hasilkan Signed URL dengan masa berlaku 300 detik (5 menit)
    const { data, error: storageError } = await supabase.storage
      .from("qris-proofs")
      .createSignedUrl(imagePath, 300);

    if (storageError || !data?.signedUrl) {
      logRuntimeWarn("actions/transaction/getQrisProofUrlAction", "Signed URL bukti QRIS gagal dibuat", storageError || imagePath);
      return {
        success: false,
        error: `Gagal memuat URL bukti QRIS: ${storageError?.message || "File tidak ditemukan"}`,
      };
    }

    return { success: true, signedUrl: data.signedUrl };
  } catch (err) {
    logAppError("actions/transaction/getQrisProofUrlAction", err, "Periksa bucket qris-proofs di Supabase Storage.");
    return {
      success: false,
      error: err?.message || "Terjadi kesalahan saat menghasilkan URL bukti QRIS.",
    };
  }
}
