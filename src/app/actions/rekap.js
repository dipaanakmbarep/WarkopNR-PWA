"use server";

/**
 * File ini dibuat untuk: Menghitung dan menyediakan data rekapitulasi penjualan (harian, mingguan, bulanan, rentang tanggal WIB) untuk Owner dan Kasir.
 * Hubungan modul: Dipanggil oleh halaman /rekap dan komponen RekapView; membaca tabel transactions/transaction_items serta memanggil RPC get_sales_recap.
 */

import { createClient } from "@/lib/supabase/server";
import { logAppError, logRuntimeWarn } from "@/lib/utils/logger";
import { getCurrentUserWithProfile } from "./auth";

// Formatter tanggal WIB tunggal di level modul untuk menghindari alokasi Intl berulang di loop transaksi
const JAKARTA_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Mengambil string tanggal hari ini dalam zona waktu Asia/Jakarta (WIB) berformat YYYY-MM-DD.
 * @returns {string} Tanggal lokal WIB hari ini.
 */
function getJakartaTodayStr() {
  return JAKARTA_DATE_FORMATTER.format(new Date());
}

/**
 * Menghitung hari Senin dan Minggu untuk minggu dari tanggal acuan
 * Menggunakan standar ISO: Senin = Hari ke-1, Minggu = Hari ke-7
 */
function getWeekBoundaries(refDateStr) {
  const [y, m, d] = (refDateStr || getJakartaTodayStr()).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayOfWeek = dt.getUTCDay(); // 0: Minggu, 1: Senin ... 6: Sabtu
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(dt.getTime() + diffToMonday * 86400000);
  const sunday = new Date(monday.getTime() + 6 * 86400000);

  const mondayStr = monday.toISOString().slice(0, 10);
  const sundayStr = sunday.toISOString().slice(0, 10);

  return { mondayStr, sundayStr };
}

/**
 * Menghitung batas awal dan akhir bulan
 */
function getMonthBoundaries(year, month) {
  const y = Number(year);
  const m = Number(month); // 1-12
  const firstDayStr = `${y}-${String(m).padStart(2, "0")}-01`;
  const lastDayDate = new Date(Date.UTC(y, m, 0)); // Hari terakhir bulan tsb
  const lastDay = lastDayDate.getUTCDate();
  const lastDayStr = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  return { firstDayStr, lastDayStr, totalDays: lastDay };
}

const NAMA_BULAN = [
  "",
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/**
 * Mengambil rekap transaksi penjualan berdasarkan periode (harian, mingguan, bulanan).
 * Zona waktu Asia/Jakarta (WIB, UTC+7).
 *
 * @param {string | object} [param] Format string YYYY-MM-DD (legacy) atau object konfigurasi
 * @returns {Promise<{ data: object | null, error: string | null }>}
 */
export async function getRekapData(param) {
  const supabase = await createClient();

  try {
    // Gunakan cache profil per request agar tidak memicu query auth/profiles ganda
    const { user, profile } = await getCurrentUserWithProfile();
    const userRole = profile?.role ?? null;

    let periodType = "daily";
    let targetDate = "";
    let weekRefDate = "";
    let targetMonth = 0;
    let targetYear = 0;
    let startDate = "";
    let endDate = "";
    let isSwapped = false;

    const todayJakarta = getJakartaTodayStr();
    const [curYear, curMonth] = todayJakarta.split("-").map(Number);

    if (typeof param === "string") {
      periodType = "daily";
      targetDate = /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : todayJakarta;
    } else if (typeof param === "object" && param !== null) {
      periodType = param.periodType || "daily";
      targetDate = param.date || todayJakarta;
      weekRefDate = param.weekRefDate || targetDate || todayJakarta;
      targetMonth = Number(param.month) || curMonth;
      targetYear = Number(param.year) || curYear;
      startDate = /^\d{4}-\d{2}-\d{2}$/.test(param.startDate || "") ? param.startDate : todayJakarta;
      endDate = /^\d{4}-\d{2}-\d{2}$/.test(param.endDate || "") ? param.endDate : todayJakarta;
    } else {
      periodType = "daily";
      targetDate = todayJakarta;
    }

    if (periodType === "custom" && startDate > endDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
      isSwapped = true;
    }

    let startIso = "";
    let endIso = "";
    let periodLabel = "";
    let periodKey = "";

    if (periodType === "daily") {
      startIso = `${targetDate}T00:00:00.000+07:00`;
      endIso = `${targetDate}T23:59:59.999+07:00`;
      const [y, m, d] = targetDate.split("-").map(Number);
      periodLabel = `${d} ${NAMA_BULAN[m]} ${y}`;
      periodKey = targetDate;
    } else if (periodType === "weekly") {
      const { mondayStr, sundayStr } = getWeekBoundaries(weekRefDate);
      startIso = `${mondayStr}T00:00:00.000+07:00`;
      endIso = `${sundayStr}T23:59:59.999+07:00`;
      const [mY, mM, mD] = mondayStr.split("-").map(Number);
      const [sY, sM, sD] = sundayStr.split("-").map(Number);
      periodLabel = `${mD} ${NAMA_BULAN[mM]} ${mY} – ${sD} ${NAMA_BULAN[sM]} ${sY}`;
      periodKey = `${mondayStr}_${sundayStr}`;
    } else if (periodType === "monthly") {
      const { firstDayStr, lastDayStr } = getMonthBoundaries(targetYear, targetMonth);
      startIso = `${firstDayStr}T00:00:00.000+07:00`;
      endIso = `${lastDayStr}T23:59:59.999+07:00`;
      periodLabel = `${NAMA_BULAN[targetMonth]} ${targetYear}`;
      periodKey = `${targetYear}-${String(targetMonth).padStart(2, "0")}`;
    } else if (periodType === "custom") {
      startIso = `${startDate}T00:00:00.000+07:00`;
      endIso = `${endDate}T23:59:59.999+07:00`;
      const [sY, sM, sD] = startDate.split("-").map(Number);
      const [eY, eM, eD] = endDate.split("-").map(Number);
      periodLabel =
        startDate === endDate
          ? `${sD} ${NAMA_BULAN[sM]} ${sY}`
          : `${sD} ${NAMA_BULAN[sM]} ${sY} – ${eD} ${NAMA_BULAN[eM]} ${eY}`;
      periodKey = `${startDate}_${endDate}`;
    }

    // Ambil transaksi & ringkasan KPI secara paralel (RLS & RPC SECURITY INVOKER mengisolasi role 'kasir' vs 'owner')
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
      .gte("transaction_time", startIso)
      .lte("transaction_time", endIso)
      .order("transaction_time", { ascending: false });

    // Defense-in-depth: kasir hanya mengambil data transaksi miliknya sendiri
    if (userRole === "kasir" && user?.id) {
      query = query.eq("profile_id", user.id);
    }

    const recapPromise = supabase.rpc("get_sales_recap", {
      p_start_time: startIso,
      p_end_time: endIso,
    });

    const [{ data: transactions, error }, { data: recapRpc, error: recapError }] = await Promise.all([
      query,
      recapPromise,
    ]);

    if (error) {
      logAppError("rekap/getRekapData", error, "Periksa koneksi database atau RLS tabel transactions.");
      return { data: null, error: `Gagal memuat rekap penjualan: ${error.message}` };
    }

    if (recapError) {
      logRuntimeWarn("rekap/getRekapData", "RPC get_sales_recap gagal, menggunakan agregasi lokal fallback", recapError);
    }

    const list = Array.isArray(transactions) ? transactions : [];

    let totalRevenue = 0;
    let cashRevenue = 0;
    let cashCount = 0;
    let qrisRevenue = 0;
    let qrisCount = 0;
    let totalItemsSold = 0;

    // Peta menu terlaris
    const menuStatsMap = new Map();
    // Peta penjualan harian (untuk periode mingguan dan bulanan)
    const dailyMap = new Map();

    for (const trx of list) {
      const amount = Number(trx.total_amount) || 0;
      totalRevenue += amount;

      if (trx.payment_method === "tunai") {
        cashCount++;
        cashRevenue += amount;
      } else if (trx.payment_method === "qris") {
        qrisCount++;
        qrisRevenue += amount;
      }

      // Hitung item & menu terlaris
      if (Array.isArray(trx.transaction_items)) {
        for (const item of trx.transaction_items) {
          const qty = Number(item.quantity) || 0;
          const subtotal = Number(item.subtotal) || 0;
          totalItemsSold += qty;

          const menuName = item.menu_name_snapshot || "Item";
          if (!menuStatsMap.has(menuName)) {
            menuStatsMap.set(menuName, { name: menuName, quantity: 0, revenue: 0 });
          }
          const currentMenu = menuStatsMap.get(menuName);
          currentMenu.quantity += qty;
          currentMenu.revenue += subtotal;
        }
      }

      // Agregasi harian berdasarkan tanggal Jakarta menggunakan formatter tunggal
      const trxTime = new Date(trx.transaction_time);
      const trxDateJakarta = JAKARTA_DATE_FORMATTER.format(trxTime);

      if (!dailyMap.has(trxDateJakarta)) {
        dailyMap.set(trxDateJakarta, {
          date: trxDateJakarta,
          count: 0,
          cashRevenue: 0,
          qrisRevenue: 0,
          totalRevenue: 0,
          itemsSold: 0,
        });
      }
      const daySummary = dailyMap.get(trxDateJakarta);
      daySummary.count += 1;
      daySummary.totalRevenue += amount;
      if (trx.payment_method === "tunai") daySummary.cashRevenue += amount;
      if (trx.payment_method === "qris") daySummary.qrisRevenue += amount;
      if (Array.isArray(trx.transaction_items)) {
        for (const item of trx.transaction_items) {
          daySummary.itemsSold += Number(item.quantity) || 0;
        }
      }
    }

    // Prioritaskan ringkasan KPI resmi dari RPC get_sales_recap bila tersedia
    const finalTotalCount = recapRpc ? Number(recapRpc.total_transactions) || 0 : list.length;
    const finalTotalRevenue = recapRpc ? Number(recapRpc.total_sales) || 0 : totalRevenue;
    const finalCashCount = recapRpc ? Number(recapRpc.tunai_count) || 0 : cashCount;
    const finalCashRevenue = recapRpc ? Number(recapRpc.tunai_total) || 0 : cashRevenue;
    const finalQrisCount = recapRpc ? Number(recapRpc.qris_count) || 0 : qrisCount;
    const finalQrisRevenue = recapRpc ? Number(recapRpc.qris_total) || 0 : qrisRevenue;
    const finalTotalItemsSold = recapRpc ? Number(recapRpc.total_items_sold) || 0 : totalItemsSold;

    // Urutkan menu terlaris berdasarkan kuantitas terbanyak
    const topMenus = Array.from(menuStatsMap.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);

    // Siapkan daftar breakdown harian lengkap
    let dailyBreakdown = [];
    if (periodType === "weekly") {
      const { mondayStr } = getWeekBoundaries(weekRefDate);
      const [mY, mM, mD] = mondayStr.split("-").map(Number);
      const mondayDate = new Date(Date.UTC(mY, mM - 1, mD, 12, 0, 0));

      for (let i = 0; i < 7; i++) {
        const d = new Date(mondayDate.getTime() + i * 86400000);
        const dStr = d.toISOString().slice(0, 10);
        const dayIdx = d.getUTCDay();
        const existing = dailyMap.get(dStr) || {
          date: dStr,
          count: 0,
          cashRevenue: 0,
          qrisRevenue: 0,
          totalRevenue: 0,
          itemsSold: 0,
        };
        dailyBreakdown.push({
          ...existing,
          dayName: NAMA_HARI[dayIdx],
        });
      }
    } else if (periodType === "monthly") {
      const { totalDays } = getMonthBoundaries(targetYear, targetMonth);
      for (let day = 1; day <= totalDays; day++) {
        const dStr = `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const dt = new Date(Date.UTC(targetYear, targetMonth - 1, day, 12, 0, 0));
        const dayIdx = dt.getUTCDay();
        const existing = dailyMap.get(dStr) || {
          date: dStr,
          count: 0,
          cashRevenue: 0,
          qrisRevenue: 0,
          totalRevenue: 0,
          itemsSold: 0,
        };
        dailyBreakdown.push({
          ...existing,
          dayNum: day,
          dayName: NAMA_HARI[dayIdx],
        });
      }
    } else if (periodType === "custom") {
      const [sY, sM, sD] = startDate.split("-").map(Number);
      const [eY, eM, eD] = endDate.split("-").map(Number);
      const startDt = new Date(Date.UTC(sY, sM - 1, sD, 12, 0, 0));
      const endDt = new Date(Date.UTC(eY, eM - 1, eD, 12, 0, 0));
      const maxDays = 366;
      let step = 0;

      for (let t = startDt.getTime(); t <= endDt.getTime() && step < maxDays; t += 86400000, step++) {
        const dt = new Date(t);
        const dStr = dt.toISOString().slice(0, 10);
        const dayIdx = dt.getUTCDay();
        const existing = dailyMap.get(dStr) || {
          date: dStr,
          count: 0,
          cashRevenue: 0,
          qrisRevenue: 0,
          totalRevenue: 0,
          itemsSold: 0,
        };
        dailyBreakdown.push({
          ...existing,
          dayName: NAMA_HARI[dayIdx],
        });
      }
    }

    return {
      data: {
        periodType,
        periodLabel,
        periodKey,
        targetDate,
        weekRefDate,
        targetMonth,
        targetYear,
        startDate,
        endDate,
        isSwapped,
        startIso,
        endIso,
        totalCount: finalTotalCount,
        totalRevenue: finalTotalRevenue,
        cashRevenue: finalCashRevenue,
        cashCount: finalCashCount,
        qrisRevenue: finalQrisRevenue,
        qrisCount: finalQrisCount,
        totalItemsSold: finalTotalItemsSold,
        topMenus,
        dailyBreakdown,
        transactions: list,
      },
      error: null,
    };
  } catch (err) {
    logAppError("rekap/getRekapData", err, "Pastikan Supabase aktif dan parameter tanggal valid.");
    return { data: null, error: err?.message || "Terjadi kesalahan sistem saat memuat rekap." };
  }
}

/**
 * Server Action untuk mengambil data rekap berdasarkan filter periode.
 *
 * @param {object} options
 * @param {'daily' | 'weekly' | 'monthly' | 'custom'} [options.periodType]
 * @param {string} [options.date]
 * @param {string} [options.weekRefDate]
 * @param {number} [options.month]
 * @param {number} [options.year]
 * @param {string} [options.startDate]
 * @param {string} [options.endDate]
 * @returns {Promise<{ data: object | null, error: string | null }>}
 */
export async function getRekapDataAction(options) {
  try {
    return await getRekapData(options);
  } catch (err) {
    logAppError("rekap/getRekapDataAction", err, "Coba muat ulang halaman rekap.");
    return { data: null, error: err?.message || "Terjadi kesalahan saat memproses laporan." };
  }
}
