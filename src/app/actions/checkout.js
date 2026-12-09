"use server";

/**
 * File ini dibuat untuk: Menyediakan Server Action pemrosesan checkout transaksi POS ke database secara atomik.
 * Hubungan modul: Dipanggil oleh CheckoutModal (online) dan sync-engine.js (antrean), memvalidasi profil/pembayaran lalu memanggil RPC create_pos_transaction.
 */

import { createClient } from "@/lib/supabase/server";
import { logAppError } from "@/lib/utils/logger";

/**
 * Server Action untuk memproses checkout transaksi POS.
 * Memverifikasi user aktif, peran RBAC ('owner'/'kasir'), nominal uang tunai/path QRIS, lalu mengeksekusi RPC create_pos_transaction.
 * @param {object} payload Muatan transaksi berisi transactionId, transactionCode, paymentMethod, items, cashReceived, dan qrisImagePath.
 * @returns {Promise<{ success: boolean, transactionId?: string, totalAmount?: number, cashReceived?: number|null, change?: number|null, error?: string }>}
 */
export async function processCheckoutAction(payload) {
  try {
    const supabase = await createClient();

    // 1. Verifikasi Autentikasi Pengguna
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Sesi telah berakhir. Silakan login kembali." };
    }

    // 2. Verifikasi Profil dan Status Akun Aktif
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return { success: false, error: "Profil pengguna tidak ditemukan." };
    }

    if (profile.is_active === false) {
      return { success: false, error: "Akun Anda telah dinonaktifkan. Hubungi Owner." };
    }

    // Verifikasi Hak Akses Role POS (owner dan kasir)
    if (!profile.role || !["owner", "kasir"].includes(profile.role)) {
      return {
        success: false,
        error: "Akses ditolak: Akun tidak memiliki izin untuk melakukan transaksi kasir POS.",
      };
    }

    // 3. Validasi Payload Transaksi
    const {
      transactionId,
      transactionCode,
      transactionTime,
      paymentMethod,
      qrisImagePath,
      items,
      cashReceived,
    } = payload || {};

    if (!transactionId || !transactionCode || !transactionTime || !paymentMethod) {
      return { success: false, error: "Parameter transaksi tidak lengkap." };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, error: "Keranjang belanja tidak boleh kosong." };
    }

    // Validasi metode pembayaran sesuai ENUM db_new ('tunai' | 'qris')
    if (paymentMethod !== "tunai" && paymentMethod !== "qris") {
      return { success: false, error: "Metode pembayaran harus Tunai atau QRIS." };
    }

    // Hitung total untuk validasi uang tunai
    let calculatedTotal = 0;
    for (const item of items) {
      const price = Number(item.unit_price) || 0;
      const qty = parseInt(item.quantity, 10) || 0;
      calculatedTotal += price * qty;
    }

    let finalCashReceived = null;
    if (paymentMethod === "tunai") {
      const received = Number(cashReceived);
      if (isNaN(received) || received < calculatedTotal) {
        return {
          success: false,
          error: `Nominal uang diterima (Rp ${(Number(cashReceived) || 0).toLocaleString("id-ID")}) kurang dari total tagihan (Rp ${calculatedTotal.toLocaleString("id-ID")}).`,
        };
      }
      finalCashReceived = received;
    }

    if (paymentMethod === "qris" && !qrisImagePath) {
      return { success: false, error: "Bukti transfer QRIS wajib disertakan." };
    }

    // 4. Eksekusi RPC create_pos_transaction dengan signature db_new.sql
    const { data: rpcResult, error: rpcError } = await supabase.rpc("create_pos_transaction", {
      p_payment_method: paymentMethod,
      p_items: items,
      p_cash_received: finalCashReceived,
      p_qris_image_path: paymentMethod === "qris" ? qrisImagePath : null,
      p_transaction_code: transactionCode,
      p_transaction_id: transactionId,
      p_transaction_time: transactionTime,
    });

    if (rpcError) {
      logAppError(
        "actions/checkout/processCheckoutAction",
        rpcError,
        "Periksa RPC create_pos_transaction, parameter pembayaran, dan stok menu."
      );
      return {
        success: false,
        errorCode: rpcError.code || null,
        error: rpcError.message || "Gagal memproses transaksi pada database.",
      };
    }

    const returnedTotal = rpcResult?.total_amount ?? calculatedTotal;
    const returnedCash =
      paymentMethod === "tunai"
        ? (rpcResult?.cash_received ?? finalCashReceived)
        : null;
    const returnedChange =
      paymentMethod === "tunai"
        ? (rpcResult?.change ?? Math.max(0, Number(returnedCash) - Number(returnedTotal)))
        : null;

    return {
      success: true,
      duplicate: rpcResult?.duplicate || false,
      transactionId: rpcResult?.transaction_id || transactionId,
      totalAmount: returnedTotal,
      cashReceived: returnedCash,
      change: returnedChange,
      data: rpcResult,
    };
  } catch (err) {
    logAppError("actions/checkout/processCheckoutAction", err, "Periksa koneksi database saat checkout.");
    return {
      success: false,
      error: err.message || "Terjadi kesalahan internal pada server saat checkout.",
    };
  }
}
