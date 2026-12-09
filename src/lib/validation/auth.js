/**
 * File ini dibuat untuk: Memvalidasi dan menormalisasi kredensial form login sebelum dikirim ke Supabase Auth.
 * Hubungan modul: Dipanggil oleh Server Action loginAction (src/app/actions/auth.js) dan diuji oleh tests/unit/validation.test.js.
 */

/**
 * Normalisasi alamat email pengguna (trim whitespace & konversi ke lowercase).
 * @param {string} rawEmail Email mentah dari input form.
 * @returns {string} Email bersih huruf kecil.
 */
export function normalizeEmail(rawEmail) {
  return typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
}

/**
 * Memvalidasi input form login (email dan password).
 * Mengembalikan { error: string } jika validasi gagal, atau null jika lolos.
 *
 * Aturan Keamanan:
 * - Email dinormalisasi (trim & lowercase).
 * - Password TIDAK DI-TRIM untuk mempertahankan integritas karakter spasi pengguna.
 * - Batas panjang wajar: Email max 255 karakter, Password max 128 karakter.
 */
export function validateLoginInput(formData) {
  const rawEmail = formData?.get ? formData.get("email") : formData?.email;
  const rawPassword = formData?.get ? formData.get("password") : formData?.password;

  const email = normalizeEmail(rawEmail);
  // Password dipertahankan apa adanya (tanpa trim)
  const password = typeof rawPassword === "string" ? rawPassword : "";

  // 1. Validasi keberadaan input
  if (!email || !password) {
    return { error: "Email dan password wajib diisi." };
  }

  // 2. Validasi batas panjang karakter
  if (email.length > 255) {
    return { error: "Email tidak boleh melebihi 255 karakter." };
  }

  if (password.length > 128) {
    return { error: "Password tidak boleh melebihi 128 karakter." };
  }

  // 3. Validasi format email secara wajar
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { error: "Format email tidak valid." };
  }

  return null;
}
