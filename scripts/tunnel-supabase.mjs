/**
 * File ini dibuat untuk: Membuka tunnel HTTPS publik (localtunnel) menuju Supabase lokal Docker (port 54321) agar dapat diakses oleh deployment Netlify saat testing.
 * Hubungan modul: Dijalankan melalui `npm run tunnel:db` di package.json, membaca konfigurasi opsional LOCALTUNNEL_SUBDOMAIN dari .env.local, lalu menjalankan `npx --yes localtunnel`.
 */

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT_DIR = process.cwd();
const ENV_LOCAL_PATH = path.join(ROOT_DIR, ".env.local");
const LOCAL_SUPABASE_PORT = 54321;
const LOCAL_SUPABASE_URL = `http://127.0.0.1:${LOCAL_SUPABASE_PORT}`;
const DEFAULT_SUBDOMAIN = "warkopnr-pos-db";
const HEALTH_TIMEOUT_MS = 2000;
const PASSWORD_TIMEOUT_MS = 2500;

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
 * Mem-parsing file .env.local menjadi pasangan key-value secara ringan tanpa dependency eksternal.
 * @param {string} filePath Path absolut file environment.
 * @returns {Record<string, string>} Objek key-value konfigurasi lokal.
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
 * Mengambil nilai subdomain dari argumen CLI (`--subdomain ...` / `--subdomain=...`), env `.env.local`, atau default.
 * @param {Record<string, string>} envLocal Hasil parsing .env.local.
 * @returns {string} Subdomain bersih (huruf kecil, angka, tanda hubung).
 */
function resolveSubdomain(envLocal) {
  const args = process.argv.slice(2);
  let cliSubdomain = "";

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--subdomain" && args[i + 1]) {
      cliSubdomain = args[i + 1];
      break;
    }
    if (arg.startsWith("--subdomain=")) {
      cliSubdomain = arg.slice("--subdomain=".length);
      break;
    }
  }

  const rawSubdomain =
    cliSubdomain ||
    envLocal.LOCALTUNNEL_SUBDOMAIN ||
    process.env.LOCALTUNNEL_SUBDOMAIN ||
    DEFAULT_SUBDOMAIN;

  // Bersihkan agar hanya mengandung karakter subdomain valid (a-z, 0-9, -)
  const sanitized = rawSubdomain
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

  return sanitized || DEFAULT_SUBDOMAIN;
}

/**
 * Memeriksa apakah server Supabase lokal pada Docker (http://127.0.0.1:54321) sedang aktif.
 * @returns {Promise<{ alive: boolean, status: number|null, latencyMs: number, reason?: string }>}
 */
async function checkLocalSupabaseHealth() {
  const healthUrl = `${LOCAL_SUPABASE_URL}/auth/v1/health`;
  const startedAt = Date.now();

  try {
    const response = await fetch(healthUrl, {
      method: "GET",
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    return {
      alive: response.status < 500,
      status: response.status,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      alive: false,
      status: null,
      latencyMs: Date.now() - startedAt,
      reason: err?.name === "TimeoutError" ? `Timeout (>${HEALTH_TIMEOUT_MS}ms)` : "Tidak merespons",
    };
  }
}

/**
 * Mengambil Tunnel Password (IP publik) dari layanan loca.lt secara opsional dengan batas waktu aman.
 * @returns {Promise<string|null>} Alamat IP publik untuk verifikasi browser atau null jika gagal.
 */
async function fetchTunnelPassword() {
  try {
    const response = await fetch("https://loca.lt/mytunnelpassword", {
      method: "GET",
      signal: AbortSignal.timeout(PASSWORD_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const text = (await response.text()).trim();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Mencetak panduan ringkas konfigurasi Netlify dan pengingat operasional setelah URL tunnel aktif.
 * @param {{ tunnelUrl: string, tunnelPassword: string|null, requestedSubdomain: string }} info Detail tunnel aktif.
 */
function printNetlifyGuide({ tunnelUrl, tunnelPassword, requestedSubdomain }) {
  const border = `${ANSI.cyan}================================================================${ANSI.reset}`;
  console.log("");
  console.log(border);
  console.log(`${ANSI.bold}${ANSI.green}  LOCALTUNNEL SUPABASE AKTIF — SIAP UNTUK TESTING NETLIFY${ANSI.reset}`);
  console.log(border);
  console.log(`  URL Tunnel Aktif   : ${ANSI.bold}${ANSI.cyan}${tunnelUrl}${ANSI.reset}`);
  console.log(`  Target Lokal       : ${ANSI.dim}${LOCAL_SUPABASE_URL}${ANSI.reset}`);
  console.log(`  Subdomain Diminta  : ${ANSI.dim}${requestedSubdomain}${ANSI.reset}`);
  console.log(
    `  Tunnel Password    : ${
      tunnelPassword
        ? `${ANSI.bold}${ANSI.yellow}${tunnelPassword}${ANSI.reset} ${ANSI.dim}(IP publik jika browser meminta verifikasi gambar Storage)${ANSI.reset}`
        : `${ANSI.dim}Tidak tersedia otomatis — buka https://loca.lt/mytunnelpassword jika diperlukan${ANSI.reset}`
    }`
  );
  console.log("");
  console.log(`${ANSI.bold}  Variabel Environment Wajib di Netlify (Site Settings -> Env Vars):${ANSI.reset}`);
  console.log(`    1. NEXT_PUBLIC_SUPABASE_URL        = ${ANSI.cyan}${tunnelUrl}${ANSI.reset}`);
  console.log(`    2. NEXT_PUBLIC_SUPABASE_ANON_KEY   = ${ANSI.dim}<Anon Key Supabase Lokal Anda>${ANSI.reset}`);
  console.log(`    3. SUPABASE_SERVICE_ROLE_KEY       = ${ANSI.dim}<Service Role Key Supabase Lokal Anda>${ANSI.reset}`);
  console.log(`    4. NEXT_PUBLIC_ENABLE_OFFLINE_SYNC = ${ANSI.green}false${ANSI.reset}`);
  console.log("");
  console.log(
    `  ${ANSI.yellow}[PENTING]${ANSI.reset} Biarkan terminal ini dan Docker Desktop tetap MENYALA selama pengujian di Netlify.`
  );
  console.log(`  ${ANSI.dim}Tekan Ctrl+C untuk menutup tunnel secara aman.${ANSI.reset}`);
  console.log(border);
  console.log("");
}

/**
 * Menghentikan proses child localtunnel secara bersih, termasuk tree proses di Windows.
 * @param {import("node:child_process").ChildProcess} child Proses child localtunnel.
 */
function stopTunnelChild(child) {
  if (!child || child.killed) return;

  if (process.platform === "win32" && child.pid) {
    // Gunakan taskkill /T /F di Windows agar proses wrapper cmd/npx ikut berhenti tuntas
    spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
      stdio: "ignore",
      shell: false,
    });
  } else {
    child.kill("SIGTERM");
  }
}

/**
 * Titik masuk utama: cek health Supabase lokal, ambil tunnel password, lalu jalankan localtunnel.
 */
async function main() {
  const envLocal = parseEnvFile(ENV_LOCAL_PATH);
  const subdomain = resolveSubdomain(envLocal);

  console.log("");
  console.log(`${ANSI.cyan}[TUNNEL]${ANSI.reset} Memeriksa koneksi Supabase lokal (${LOCAL_SUPABASE_URL})...`);

  // 1. Pre-check Docker / Supabase Lokal
  const health = await checkLocalSupabaseHealth();
  if (!health.alive) {
    console.error("");
    console.error(`${ANSI.red}${ANSI.bold}[TUNNEL ERROR]${ANSI.reset} Supabase lokal di Docker tidak dapat dijangkau (${health.reason || "OFF"}).`);
    console.error(`${ANSI.yellow}Langkah perbaikan:${ANSI.reset}`);
    console.error("  1. Pastikan Docker Desktop sudah menyala.");
    console.error("  2. Jalankan: npx supabase start");
    console.error("  3. Setelah aktif di port 54321, jalankan kembali: npm run tunnel:db");
    console.error("");
    process.exit(1);
  }

  console.log(
    `${ANSI.green}[TUNNEL]${ANSI.reset} Supabase lokal terdeteksi AKTIF (HTTP ${health.status}, ${health.latencyMs}ms).`
  );
  console.log(
    `${ANSI.cyan}[TUNNEL]${ANSI.reset} Membuka localtunnel ke port ${LOCAL_SUPABASE_PORT} (subdomain: ${subdomain})...`
  );

  // 2. Ambil tunnel password (IP publik) secara paralel tanpa memblokir proses
  const passwordPromise = fetchTunnelPassword();

  // 3. Jalankan `npx --yes localtunnel` menggunakan shell: true agar mulus di Windows
  const child = spawn(
    "npx",
    ["--yes", "localtunnel", "--port", String(LOCAL_SUPABASE_PORT), "--subdomain", subdomain],
    {
      cwd: ROOT_DIR,
      shell: true,
      stdio: ["inherit", "pipe", "pipe"],
    }
  );

  let guidePrinted = false;

  // Baca output stdout untuk menangkap URL publik `your url is: https://...`
  child.stdout?.on("data", async (chunk) => {
    const text = chunk.toString();
    process.stdout.write(text);

    const match = text.match(/https:\/\/[^\s]+/i);
    if (match && !guidePrinted) {
      guidePrinted = true;
      const tunnelUrl = match[0].trim().replace(/\/+$/, "");
      const tunnelPassword = await passwordPromise;
      printNetlifyGuide({
        tunnelUrl,
        tunnelPassword,
        requestedSubdomain: subdomain,
      });
    }
  });

  child.stderr?.on("data", (chunk) => {
    process.stderr.write(chunk.toString());
  });

  // 4. Penanganan Clean Shutdown (Ctrl+C / SIGTERM)
  let isShuttingDown = false;
  const handleShutdown = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`\n${ANSI.yellow}[TUNNEL]${ANSI.reset} Menutup koneksi localtunnel...`);
    stopTunnelChild(child);
    setTimeout(() => process.exit(0), 250);
  };

  process.on("SIGINT", handleShutdown);
  process.on("SIGTERM", handleShutdown);

  child.on("error", (err) => {
    console.error(`${ANSI.red}[TUNNEL ERROR]${ANSI.reset} Gagal menjalankan localtunnel:`, err.message);
    process.exit(1);
  });

  child.on("exit", (code) => {
    if (!isShuttingDown) {
      console.log(`${ANSI.dim}[TUNNEL] Proses localtunnel berakhir (exit code: ${code ?? 0}).${ANSI.reset}`);
      process.exit(code ?? 0);
    }
  });
}

main().catch((err) => {
  console.error(`${ANSI.red}[TUNNEL ERROR]${ANSI.reset} Terjadi kesalahan tak terduga:`, err);
  process.exit(1);
});
