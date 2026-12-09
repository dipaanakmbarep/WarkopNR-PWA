/**
 * File ini dibuat untuk: Launcher development mode Hybrid (deteksi otomatis Docker/Supabase lokal vs Cloud fallback) serta panduan terminal `npm run docs`.
 * Hubungan modul: Dijalankan oleh skrip package.json (`npm run dev`, `npm run dev:cloud`, `npm run docs`), membaca .env.local lalu meluncurkan `next dev`.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT_DIR = process.cwd();
const ENV_LOCAL_PATH = path.join(ROOT_DIR, ".env.local");
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, "package.json");
const DEFAULT_LOCAL_URL = "http://127.0.0.1:54321";
const HEALTH_TIMEOUT_MS = 1000;

const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
};

/**
 * Membaca nomor versi aplikasi dari package.json di root proyek.
 * @returns {string} Versi aplikasi atau fallback "0.1.0".
 */
function getAppVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
    return pkg.version || "0.1.0";
  } catch {
    return "0.1.0";
  }
}

/**
 * Mem-parsing isi berkas .env.local menjadi pasangan key-value tanpa dependency tambahan.
 * @param {string} filePath Path absolut file environment.
 * @returns {Record<string, string>} Objek variabel environment lokal.
 */
function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const content = fs.readFileSync(filePath, "utf8");
  const result = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    result[key] = value;
  }

  return result;
}

/**
 * Melakukan ping singkat ke endpoint health Supabase lokal untuk mendeteksi status Docker.
 * @param {string} baseUrl URL dasar instance Supabase lokal.
 * @returns {Promise<{ alive: boolean, status: number|null, latencyMs: number, reason?: string }>}
 */
async function checkLocalSupabaseHealth(baseUrl) {
  const cleanBase = (baseUrl || DEFAULT_LOCAL_URL).replace(/\/+$/, "");
  const healthUrl = `${cleanBase}/auth/v1/health`;
  const startedAt = Date.now();

  try {
    const response = await fetch(healthUrl, {
      method: "GET",
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    const latencyMs = Date.now() - startedAt;
    return {
      alive: response.status < 500,
      status: response.status,
      latencyMs,
    };
  } catch (err) {
    return {
      alive: false,
      status: null,
      latencyMs: Date.now() - startedAt,
      reason: err?.name === "TimeoutError" ? "Timeout (>1000ms)" : "Tidak merespons",
    };
  }
}

/**
 * Mencetak ringkasan mode koneksi, status Auth/DB, dan rute aktif sebelum dev server berjalan.
 * @param {object} params Parameter status lingkungan yang sudah dievaluasi.
 */
function printStartupSummary({
  version,
  modeLabel,
  modeColor,
  envConfigured,
  authStatusLabel,
  authStatusColor,
  offlineSyncEnabled,
  minorWarnings,
}) {
  const border = `${ANSI.cyan}================================================================${ANSI.reset}`;
  console.log("");
  console.log(border);
  console.log(
    `${ANSI.bold}${ANSI.cyan}  WARKOP NR POS PWA v${version} — STATUS OPERASIONAL SISTEM${ANSI.reset}`
  );
  console.log(border);
  console.log(`  Mode Koneksi   : ${modeColor}${ANSI.bold}${modeLabel}${ANSI.reset}`);
  console.log(
    `  Env URL & Key  : ${
      envConfigured
        ? `${ANSI.green}OK (Terkonfigurasi)${ANSI.reset}`
        : `${ANSI.yellow}WARNING: belum terkonfigurasi${ANSI.reset}`
    }`
  );
  console.log(`  Auth / DB      : ${authStatusColor}${authStatusLabel}${ANSI.reset}`);
  console.log(
    `  Offline-Sync   : ${
      offlineSyncEnabled
        ? `${ANSI.cyan}ON (UI Sync Aktif)${ANSI.reset}`
        : `${ANSI.dim}OFF (Online Real-Time · Atomic RPC)${ANSI.reset}`
    }`
  );
  console.log("  Rute Owner     : / | /menu | /rekap | /transaksi");
  console.log("  Rute Kasir     : /pos | /rekap");
  console.log(`  Dokumentasi    : ${ANSI.dim}Jalankan 'npm run docs' untuk panduan lengkap${ANSI.reset}`);
  if (minorWarnings.length > 0) {
    for (const warn of minorWarnings) {
      console.log(`  ${ANSI.yellow}[CONFIG WARN]${ANSI.reset}  : ${ANSI.dim}${warn}${ANSI.reset}`);
    }
  }
  console.log(border);
  console.log("");
}

/**
 * Mencetak dokumentasi operasional cepat dan checklist deploy ke terminal (`npm run docs`).
 * @param {object} params Ringkasan konfigurasi environment dan status health database.
 */
function printTerminalDocs({
  version,
  localUrl,
  hasLocalConfig,
  hasServiceKey,
  hasCloudConfig,
  offlineSyncEnabled,
  health,
}) {
  const border = `${ANSI.cyan}================================================================${ANSI.reset}`;
  const dbStatus = health.alive
    ? `${ANSI.green}ONLINE (HTTP ${health.status}, ${health.latencyMs}ms @ ${localUrl})${ANSI.reset}`
    : hasCloudConfig
      ? `${ANSI.cyan}Lokal OFF (${health.reason || "offline"}) — Fallback Cloud siap${ANSI.reset}`
      : `${ANSI.yellow}Lokal OFF (${health.reason || "offline"}) — Safe Mode (/login)${ANSI.reset}`;

  console.log("");
  console.log(border);
  console.log(`${ANSI.bold}${ANSI.cyan}  DOKUMENTASI OPERASIONAL — WARKOP NR POS PWA v${version}${ANSI.reset}`);
  console.log(border);
  console.log("");
  console.log(`${ANSI.bold}1. STATUS ENVIRONMENT & DATABASE${ANSI.reset}`);
  console.log(`   - Lokal Env (.env.local) : ${hasLocalConfig ? `${ANSI.green}Terkonfigurasi${ANSI.reset}` : `${ANSI.yellow}Belum Lengkap${ANSI.reset}`}`);
  console.log(`   - Service Role Key       : ${hasServiceKey ? `${ANSI.green}Ada (Server-only)${ANSI.reset}` : `${ANSI.yellow}Kosong${ANSI.reset}`}`);
  console.log(`   - Supabase Cloud Backup  : ${hasCloudConfig ? `${ANSI.cyan}Terkonfigurasi${ANSI.reset}` : `${ANSI.dim}Belum disetel (opsional)${ANSI.reset}`}`);
  console.log(`   - Offline-Sync Flag      : ${offlineSyncEnabled ? `${ANSI.cyan}true${ANSI.reset}` : "false (Online Real-Time)"}`);
  console.log(`   - Koneksi Supabase Lokal : ${dbStatus}`);
  console.log("");
  console.log(`${ANSI.bold}2. RUTE & HAK AKSES (RBAC)${ANSI.reset}`);
  console.log("   - Owner (/): Dashboard ringkasan omzet, KPI Tunai vs QRIS, grafik penjualan");
  console.log("   - Owner (/menu): Tambah/Edit penuh produk (nama, kategori slug, harga, stok, deskripsi, foto, status), Varian, Stok +/-");
  console.log("   - Owner (/rekap): Rekap rentang tanggal WIB via RPC get_sales_recap & Export PDF/Excel");
  console.log("   - Owner (/transaksi): Riwayat transaksi semua kasir, rincian Tunai/Kembalian, & audit bukti QRIS");
  console.log("   - Kasir (/pos): Halaman POS (cari/filter kategori, varian & catatan, Tunai hitung kembalian, QRIS upload bukti, cetak struk 58mm/80mm)");
  console.log("   - Kasir (/rekap): Rekap penjualan pribadi berdasarkan rentang tanggal WIB");
  console.log("   - Publik (/login): Halaman otentikasi (fail-fast meski DB lokal nonaktif)");
  console.log("");
  console.log(`${ANSI.bold}3. PERINTAH NPM PENTING${ANSI.reset}`);
  console.log("   - npm run dev         : Jalankan dev server mode Hybrid (otomatis cek Docker / Cloud)");
  console.log("   - npm run dev:cloud   : Paksa mode development ke Supabase Cloud");
  console.log("   - npm run build       : Build bundle produksi teroptimasi (Next.js 16 Turbopack)");
  console.log("   - npm run start       : Jalankan server produksi lokal setelah build");
  console.log("   - npm run lint        : Audit ESLint (wajib 0 error, 0 warning)");
  console.log("   - npm run knip        : Audit dead code, export, & dependency tak terpakai");
  console.log("   - npm run depcruise   : Verifikasi 0 circular dependency pada src/");
  console.log("   - npm run test        : Jalankan seluruh unit test Vitest");
  console.log("   - npm run test:e2e    : Jalankan test end-to-end Playwright");
  console.log("   - npm run docs        : Cetak panduan operasional cepat ini tanpa menjalankan server");
  console.log("");
  console.log(`${ANSI.bold}4. CHECKLIST SINGKAT DEPLOY PRODUKSI${ANSI.reset}`);
  console.log("   [ ] Jalankan migrasi kanonikal supabase/migrations/20261203000000_canonical_warkopnr_schema.sql");
  console.log("   [ ] Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY");
  console.log("   [ ] Pastikan NEXT_PUBLIC_ENABLE_OFFLINE_SYNC=false (kecuali ingin mengaktifkan UI offline)");
  console.log("   [ ] Lulus full verification gate: lint, knip, depcruise, test, build, test:e2e");
  console.log(border);
  console.log("");
}

/**
 * Menjalankan proses child `npx next dev` dengan environment override opsional (misal ke Cloud).
 * @param {Record<string, string>} [envOverrides={}] Override URL/Key Supabase untuk sesi dev.
 */
function startNextDev(envOverrides = {}) {
  const child = spawn("npx next dev", [], {
    stdio: "inherit",
    shell: true,
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      ...envOverrides,
    },
  });

  const forwardSignal = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };

  process.on("SIGINT", () => forwardSignal("SIGINT"));
  process.on("SIGTERM", () => forwardSignal("SIGTERM"));

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

/**
 * Titik masuk utama launcher: menentukan mode Docs, Cloud paksa, Docker Lokal, Cloud Fallback, atau Safe Mode.
 */
async function main() {
  const version = getAppVersion();
  const showDocsOnly = process.argv.includes("--docs") || process.argv.includes("--info");
  const forceCloud = process.argv.includes("--cloud");
  const envLocal = parseEnvFile(ENV_LOCAL_PATH);

  const localUrl =
    envLocal.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    DEFAULT_LOCAL_URL;
  const localAnonKey =
    envLocal.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  const hasServiceKey = Boolean(
    envLocal.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const offlineSyncEnabled =
    (envLocal.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC || process.env.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC) ===
    "true";

  const cloudUrl = envLocal.CLOUD_SUPABASE_URL || process.env.CLOUD_SUPABASE_URL || "";
  const cloudAnonKey =
    envLocal.CLOUD_SUPABASE_ANON_KEY || process.env.CLOUD_SUPABASE_ANON_KEY || "";
  const hasCloudConfig = Boolean(cloudUrl && cloudAnonKey);
  const hasLocalConfig = Boolean(
    (envLocal.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) && localAnonKey
  );

  if (showDocsOnly) {
    const health = await checkLocalSupabaseHealth(localUrl);
    printTerminalDocs({
      version,
      localUrl,
      hasLocalConfig,
      hasServiceKey,
      hasCloudConfig,
      offlineSyncEnabled,
      health,
    });
    return;
  }

  const minorWarnings = [];
  if (!hasCloudConfig) {
    minorWarnings.push(
      "CLOUD_SUPABASE_URL / CLOUD_SUPABASE_ANON_KEY belum diisi (opsional untuk fallback Cloud)."
    );
  }

  if (forceCloud) {
    if (hasCloudConfig) {
      printStartupSummary({
        version,
        modeLabel: "Supabase Cloud (Mode Cloud Paksa)",
        modeColor: ANSI.cyan,
        envConfigured: true,
        authStatusLabel: "Terhubung ke endpoint Cloud",
        authStatusColor: ANSI.green,
        offlineSyncEnabled,
        minorWarnings: [],
      });
      startNextDev({
        NEXT_PUBLIC_SUPABASE_URL: cloudUrl,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: cloudAnonKey,
      });
      return;
    }

    printStartupSummary({
      version,
      modeLabel: "Safe/Offline Mode (Cloud belum dikonfigurasi)",
      modeColor: ANSI.yellow,
      envConfigured: hasLocalConfig,
      authStatusLabel: "Offline — Halaman /login tetap dapat diakses",
      authStatusColor: ANSI.yellow,
      offlineSyncEnabled,
      minorWarnings,
    });
    startNextDev();
    return;
  }

  const health = await checkLocalSupabaseHealth(localUrl);

  if (health.alive) {
    printStartupSummary({
      version,
      modeLabel: "Docker/Supabase Lokal",
      modeColor: ANSI.green,
      envConfigured: hasLocalConfig,
      authStatusLabel: `OK (HTTP ${health.status}, ${health.latencyMs}ms)`,
      authStatusColor: ANSI.green,
      offlineSyncEnabled,
      minorWarnings,
    });
    startNextDev();
    return;
  }

  if (hasCloudConfig) {
    printStartupSummary({
      version,
      modeLabel: "Supabase Cloud (Docker Lokal OFF -> Fallback Otomatis)",
      modeColor: ANSI.cyan,
      envConfigured: true,
      authStatusLabel: `Lokal OFF (${health.reason || "offline"}, ${health.latencyMs}ms) -> Beralih ke Cloud`,
      authStatusColor: ANSI.cyan,
      offlineSyncEnabled,
      minorWarnings: [],
    });
    startNextDev({
      NEXT_PUBLIC_SUPABASE_URL: cloudUrl,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: cloudAnonKey,
    });
    return;
  }

  printStartupSummary({
    version,
    modeLabel: "Safe/Offline Mode (Docker OFF & Cloud belum dikonfigurasi)",
    modeColor: ANSI.yellow,
    envConfigured: hasLocalConfig,
    authStatusLabel: `OFF (${health.reason || "offline"}, ${health.latencyMs}ms) — /login tetap dapat diakses`,
    authStatusColor: ANSI.yellow,
    offlineSyncEnabled,
    minorWarnings,
  });
  startNextDev();
}

main().catch((err) => {
  console.error(`${ANSI.red}[HYBRID ERROR]${ANSI.reset} Gagal menjalankan launcher:`, err);
  process.exit(1);
});
