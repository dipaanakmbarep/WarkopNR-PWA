/**
 * File ini dibuat untuk: Menyegarkan sesi autentikasi Supabase di Edge Proxy, menegakkan RBAC rute Owner/Kasir, serta membersihkan cookie sesi basi.
 * Hubungan modul: Dipanggil oleh src/proxy.js pada setiap permintaan rute terproteksi dan terhubung dengan Supabase Auth + tabel profiles.
 */

import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { logConfigWarn, logRuntimeWarn, logAppError } from "@/lib/utils/logger";
import { getSupabaseGlobalHeaders } from "./tunnel";

const OWNER_ONLY_ROUTES = ["/", "/menu", "/transaksi"];
const AUTH_TIMEOUT_MS = 2500;

/**
 * Memeriksa apakah error berasal dari jaringan terputus atau timeout pemanggilan Supabase.
 * @param {unknown} err Objek error hasil auth/query.
 * @returns {boolean} True jika terindikasi gangguan koneksi atau timeout.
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
    message.includes("aborted") ||
    message.includes("econnrefused") ||
    code === "econnrefused" ||
    causeCode === "econnrefused"
  );
}

/**
 * Mendeteksi error refresh token basi agar proxy dapat menghapus cookie tanpa memunculkan spam stack trace.
 * @param {unknown} err Objek error dari Supabase Auth.
 * @returns {boolean} True bila token refresh tidak ditemukan atau sudah tidak berlaku.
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
 * Menghapus seluruh cookie autentikasi Supabase berawalan "sb-" atau "-auth-token" dari respons HTTP.
 * @param {import("next/server").NextRequest} request Permintaan masuk untuk membaca daftar cookie.
 * @param {import("next/server").NextResponse} response Respons keluar (render atau redirect) tempat penghapusan cookie ditulis.
 * @returns {import("next/server").NextResponse} Respons dengan cookie basi sudah kedaluwarsa (maxAge: 0).
 */
function clearSupabaseAuthCookies(request, response) {
  request.cookies.getAll().forEach((c) => {
    if (c.name.startsWith("sb-") || c.name.includes("-auth-token")) {
      response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
    }
  });
  return response;
}

/**
 * Membungkus promise dengan batas waktu fail-fast agar proxy tidak menggantung saat database tidak aktif.
 * @param {Promise<any>} promise Promise target yang dipantau.
 * @param {number} [ms=AUTH_TIMEOUT_MS] Batas waktu tunggu dalam milidetik.
 * @returns {Promise<any>} Hasil promise atau error TimeoutError.
 */
function withTimeout(promise, ms = AUTH_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const timeoutErr = new Error("Supabase request timeout");
      timeoutErr.name = "TimeoutError";
      reject(timeoutErr);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * Membuat wrapper fetch dengan AbortSignal.timeout agar seluruh permintaan Auth/PostgREST fail-fast.
 * @param {number} [ms=AUTH_TIMEOUT_MS] Batas waktu per request jaringan.
 * @returns {Function} Fungsi fetch kustom untuk klien Supabase SSR.
 */
function createFetchWithTimeout(ms = AUTH_TIMEOUT_MS) {
  return (input, init = {}) => {
    const timeoutSignal = AbortSignal.timeout(ms);
    const signal = init?.signal
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;
    return fetch(input, { ...init, signal });
  };
}

/**
 * Fungsi utama proxy sesi yang memverifikasi user, profil aktif, dan otorisasi rute Owner vs Kasir.
 * @param {import("next/server").NextRequest} request Permintaan halaman masuk.
 * @returns {Promise<import("next/server").NextResponse>} Respons halaman atau pengalihan aman.
 */
export async function updateSession(request) {
  const url = request.nextUrl.clone();
  const isLoginPage = url.pathname === "/login";
  const allCookies = request.cookies.getAll();
  const hasSupabaseCookie = allCookies.some((c) => c.name.startsWith("sb-"));

  // Fast-path untuk /login: tanpa cookie sb-, langsung render tanpa memanggil Supabase
  if (isLoginPage && !hasSupabaseCookie) {
    return NextResponse.next({ request });
  }

  // Fast-path rute terproteksi tanpa cookie sb-: langsung redirect ke /login tanpa round-trip Auth
  if (!isLoginPage && !hasSupabaseCookie) {
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const tunnelHeaders = getSupabaseGlobalHeaders(supabaseUrl);

  if (!supabaseUrl || !supabaseAnonKey) {
    logConfigWarn(
      "supabase/proxy",
      "NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum dikonfigurasi.",
      "Periksa file .env.local atau jalankan npm run dev untuk mode Hybrid."
    );
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
      global: {
        fetch: createFetchWithTimeout(AUTH_TIMEOUT_MS),
        ...(tunnelHeaders ? { headers: tunnelHeaders } : {}),
      },
    }
  );

  let user = null;
  let profile = null;

  try {
    const {
      data: { user: fetchedUser },
      error: authError,
    } = await withTimeout(supabase.auth.getUser(), AUTH_TIMEOUT_MS);

    if (authError && isStaleRefreshTokenError(authError)) {
      logRuntimeWarn(
        "supabase/proxy",
        `Token sesi basi terdeteksi saat mengakses ${url.pathname}, membersihkan cookie autentikasi.`
      );
      if (isLoginPage) {
        return clearSupabaseAuthCookies(request, supabaseResponse);
      }
      url.pathname = "/login";
      const redirectRes = NextResponse.redirect(url);
      return clearSupabaseAuthCookies(request, redirectRes);
    }

    if (authError && isConnectionError(authError)) {
      throw authError;
    }

    user = fetchedUser ?? null;

    if (user) {
      const { data: fetchedProfile, error: profileError } = await withTimeout(
        supabase
          .from("profiles")
          .select("role, is_active")
          .eq("id", user.id)
          .single(),
        AUTH_TIMEOUT_MS
      );

      if (profileError && isConnectionError(profileError)) {
        throw profileError;
      }

      profile = fetchedProfile ?? null;
    }
  } catch (err) {
    if (isStaleRefreshTokenError(err)) {
      logRuntimeWarn(
        "supabase/proxy",
        `Token sesi basi terdeteksi saat mengakses ${url.pathname}, membersihkan cookie autentikasi.`
      );
      if (isLoginPage) {
        return clearSupabaseAuthCookies(request, supabaseResponse);
      }
      url.pathname = "/login";
      const redirectRes = NextResponse.redirect(url);
      return clearSupabaseAuthCookies(request, redirectRes);
    }

    if (isConnectionError(err)) {
      logRuntimeWarn(
        "supabase/proxy",
        `Koneksi Supabase gagal/timeout saat mengakses ${url.pathname}`,
        err
      );
      if (isLoginPage) {
        return supabaseResponse;
      }
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("connection", "offline");
      return NextResponse.redirect(url);
    }

    logAppError("supabase/proxy", err, "Periksa konfigurasi sesi atau refresh browser.");
    if (!isLoginPage) {
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  // 1. Jika belum login dan bukan di halaman /login
  if (!user && !isLoginPage) {
    url.pathname = "/login";
    const redirectRes = NextResponse.redirect(url);
    if (hasSupabaseCookie) {
      clearSupabaseAuthCookies(request, redirectRes);
    }
    return redirectRes;
  }

  if (!user && isLoginPage && hasSupabaseCookie) {
    return clearSupabaseAuthCookies(request, supabaseResponse);
  }

  // 2. Jika user terautentikasi
  if (user) {
    // 2a. Akun terautentikasi tetapi tidak memiliki baris di public.profiles (orphaned user)
    if (!profile) {
      if (!isLoginPage || url.searchParams.get("error") !== "unauthorized") {
        url.pathname = "/login";
        url.searchParams.set("error", "unauthorized");
        const redirectRes = NextResponse.redirect(url);
        return clearSupabaseAuthCookies(request, redirectRes);
      }
      return supabaseResponse;
    }

    // 2b. Akun terdaftar tetapi dinonaktifkan (is_active = false)
    if (profile.is_active === false) {
      if (!isLoginPage || url.searchParams.get("error") !== "inactive") {
        url.pathname = "/login";
        url.searchParams.set("error", "inactive");
        const redirectRes = NextResponse.redirect(url);
        return clearSupabaseAuthCookies(request, redirectRes);
      }
      return supabaseResponse;
    }

    // 2c. Pengguna aktif yang sudah login dilarang membuka halaman /login
    if (isLoginPage) {
      url.pathname = profile.role === "kasir" ? "/pos" : "/";
      url.searchParams.delete("error");
      url.searchParams.delete("connection");
      return NextResponse.redirect(url);
    }

    // 2d. Role non-owner diarahkan ke /pos jika mencoba mengakses rute khusus owner
    if (profile.role !== "owner") {
      const isOwnerOnlyRoute = OWNER_ONLY_ROUTES.some((route) =>
        route === "/"
          ? url.pathname === "/"
          : url.pathname === route || url.pathname.startsWith(`${route}/`)
      );

      if (isOwnerOnlyRoute) {
        url.pathname = "/pos";
        return NextResponse.redirect(url);
      }
    }
  }

  return supabaseResponse;
}
