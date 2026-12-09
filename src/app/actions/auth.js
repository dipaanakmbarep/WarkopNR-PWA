"use server";

/**
 * File ini dibuat untuk: Menangani seluruh Server Actions autentikasi (cek profil aktif, login RBAC, dan logout).
 * Hubungan modul: Dipanggil oleh AuthenticatedLayout, halaman rute terlindungi, LoginForm, dan LogoutButton dengan kueri Supabase Auth & tabel profiles.
 */

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { validateLoginInput, normalizeEmail } from "@/lib/validation/auth";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { logRuntimeWarn, logAppError } from "@/lib/utils/logger";

const DB_UNREACHABLE_MESSAGE =
  "Server database tidak dapat dijangkau. Pastikan Docker/Supabase lokal aktif atau gunakan mode Supabase Cloud.";

/**
 * Memeriksa apakah error berasal dari kegagalan jaringan atau server database tidak terjangkau.
 * @param {unknown} err Objek error hasil pemanggilan Supabase.
 * @returns {boolean} True jika terindikasi error jaringan/timeout/ECONNREFUSED.
 */
function isConnectionError(err) {
  if (!err) return false;
  const name = typeof err.name === "string" ? err.name : "";
  const message = typeof err.message === "string" ? err.message.toLowerCase() : "";
  const code = typeof err.code === "string" ? err.code.toLowerCase() : "";
  const causeCode = typeof err.cause?.code === "string" ? err.cause.code.toLowerCase() : "";

  return (
    name === "AuthRetryableFetchError" ||
    name === "AbortError" ||
    name === "TimeoutError" ||
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("econnrefused") ||
    code === "econnrefused" ||
    causeCode === "econnrefused"
  );
}

/**
 * Memeriksa apakah error auth disebabkan oleh cookie refresh token yang sudah basi/tidak valid.
 * @param {unknown} err Objek error dari Supabase Auth.
 * @returns {boolean} True bila kode/pesan menandakan refresh token kedaluwarsa atau hilang.
 */
function isStaleRefreshTokenError(err) {
  if (!err) return false;
  const code = typeof err.code === "string" ? err.code.toLowerCase() : "";
  const message = typeof err.message === "string" ? err.message.toLowerCase() : "";

  return (
    code === "refresh_token_not_found" ||
    code === "invalid_refresh_token" ||
    message.includes("refresh token not found") ||
    message.includes("invalid refresh token")
  );
}

/**
 * Implementasi internal ter-memoize per request (React cache) untuk mengambil user dan profil aktif.
 * Menghindari query ganda antara AuthenticatedLayout, halaman rute, dan getRekapData dalam satu SSR request.
 */
const getCachedCurrentUserWithProfile = cache(async () => {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError && isStaleRefreshTokenError(authError)) {
      return { user: null, profile: null };
    }

    if (authError || !user) {
      return { user: null, profile: null };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, display_name, role, is_active")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return { user, profile: null };
    }

    return { user, profile };
  } catch (err) {
    if (isStaleRefreshTokenError(err)) {
      return { user: null, profile: null };
    }
    if (isConnectionError(err)) {
      logRuntimeWarn("actions/auth/getCurrentUserWithProfile", "Koneksi database tidak terjangkau", err);
      return { user: null, profile: null };
    }
    logAppError("actions/auth/getCurrentUserWithProfile", err, "Periksa status sesi Supabase.");
    return { user: null, profile: null };
  }
});

/**
 * Mengambil data user yang sedang login beserta profilnya dari tabel profiles.
 * Menjamin validasi server-side menggunakan auth.getUser() dengan deduplikasi React cache() per request.
 */
export async function getCurrentUserWithProfile() {
  return getCachedCurrentUserWithProfile();
}

/**
 * Server action untuk menangani login pengguna dengan verifikasi profil aktif dan role RBAC.
 */
export async function loginAction(prevState, formData) {
  // 1. Validasi Input Form
  const validationError = validateLoginInput(formData);
  if (validationError) {
    return { ...validationError, timestamp: Date.now() };
  }

  const rawEmail = formData.get("email");
  const rawPassword = formData.get("password");

  // 2. Normalisasi Email (trim & lowercase) dan Pertahankan Password Asli (tanpa trim)
  const email = normalizeEmail(rawEmail);
  const password = typeof rawPassword === "string" ? rawPassword : "";

  try {
    const supabase = await createClient();

    // 3. Autentikasi dengan Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData?.user) {
      const errorMsg = authError?.message?.toLowerCase() || "";
      const status = authError?.status;

      // A. Deteksi Masalah Koneksi / Network / Docker OFF
      if (isConnectionError(authError)) {
        logRuntimeWarn("actions/auth/loginAction", "Login gagal karena server database tidak terjangkau", authError);
        return { error: DB_UNREACHABLE_MESSAGE, timestamp: Date.now() };
      }

      // B. Deteksi Rate Limiting (HTTP 429 atau pesan rate limit)
      if (status === 429 || errorMsg.includes("rate limit") || errorMsg.includes("over_email_send_rate_limit")) {
        return { error: "Terlalu banyak percobaan login. Silakan tunggu beberapa saat sebelum mencoba lagi.", timestamp: Date.now() };
      }

      // C. Deteksi Email Belum Dikonfirmasi
      if (errorMsg.includes("email not confirmed") || errorMsg.includes("email_not_confirmed")) {
        return { error: "Email akun Anda belum dikonfirmasi. Hubungi Owner untuk verifikasi akun.", timestamp: Date.now() };
      }

      // D. Kredensial Salah (Generic error untuk mencegah user enumeration)
      return { error: "Email atau password yang Anda masukkan salah.", timestamp: Date.now() };
    }

    // 4. Verifikasi Profil Pengguna dari tabel public.profiles
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, is_active, display_name")
      .eq("id", authData.user.id)
      .single();

    if (profileError && isConnectionError(profileError)) {
      logRuntimeWarn("actions/auth/loginAction", "Query profil gagal karena koneksi terputus", profileError);
      return { error: DB_UNREACHABLE_MESSAGE, timestamp: Date.now() };
    }

    // 4a. Tangani Orphaned User (Terdaftar di auth.users tetapi profil tidak ada)
    if (profileError || !profile) {
      await supabase.auth.signOut();
      return { error: "Akun Anda tidak memiliki profil yang terdaftar. Hubungi Owner.", timestamp: Date.now() };
    }

    // 4b. Tangani Akun Dinonaktifkan (is_active === false)
    if (profile.is_active === false) {
      await supabase.auth.signOut();
      return { error: "Akun Anda telah dinonaktifkan. Hubungi Owner untuk aktivasi.", timestamp: Date.now() };
    }

    // 4c. Validasi Role Resmi POS Warkop NR ('owner' atau 'kasir')
    if (!profile.role || !["owner", "kasir"].includes(profile.role)) {
      await supabase.auth.signOut();
      return { error: "Akses ditolak: Akun tidak memiliki peran resmi untuk sistem POS.", timestamp: Date.now() };
    }

    // 5. Login Sukses -> Kembalikan target redirect agar UI dapat menampilkan animasi sukses
    const targetRedirect = profile.role === "kasir" ? "/pos" : "/";
    return {
      success: true,
      redirectTo: targetRedirect,
      role: profile.role,
      displayName: profile.display_name || "",
      timestamp: Date.now(),
    };
  } catch (err) {
    if (isConnectionError(err)) {
      logRuntimeWarn("actions/auth/loginAction", "Exception koneksi saat proses login", err);
      return { error: DB_UNREACHABLE_MESSAGE, timestamp: Date.now() };
    }
    logAppError("actions/auth/loginAction", err, "Periksa endpoint Auth Supabase dan kredensial.");
    return { error: "Terjadi kesalahan saat menghubungi server autentikasi. Silakan coba lagi.", timestamp: Date.now() };
  }
}

/**
 * Server action untuk logout, membersihkan cookie sesi Supabase (sb-*), dan merevalidasi cache layout.
 * @returns {Promise<{ success: boolean }>} Status selesai logout agar client melakukan navigasi bersih.
 */
export async function logoutAction() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (err) {
    logRuntimeWarn("actions/auth/logoutAction", "Gagal memanggil signOut ke server, tetap lanjut bersihkan cookie", err);
  }

  // Hapus seluruh cookie sesi Supabase secara eksplisit agar browser tidak mengirim token usang
  try {
    const cookieStore = await cookies();
    for (const cookie of cookieStore.getAll()) {
      if (cookie.name.startsWith("sb-") || cookie.name.includes("-auth-token")) {
        cookieStore.set(cookie.name, "", { path: "/", maxAge: 0 });
      }
    }
  } catch (err) {
    logRuntimeWarn("actions/auth/logoutAction", "Gagal membersihkan cookie sb-* secara manual", err);
  }

  // Revalidasi seluruh layout agar state Server Component dan cache rute ikut direset
  revalidatePath("/", "layout");
  return { success: true };
}
