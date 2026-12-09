/**
 * File ini dibuat untuk: Menjaga seluruh rute terproteksi di bawah grup (authenticated) agar hanya diakses pengguna login aktif.
 * Hubungan modul: Memverifikasi sesi via getCurrentUserWithProfile (src/app/actions/auth.js) dan membungkus anak rute dengan DashboardShell.
 */

import { connection } from "next/server";
import { getCurrentUserWithProfile } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/layout/dashboard-shell";

export const instant = false;

/**
 * Layout Server Component terautentikasi yang memvalidasi sesi, keberadaan profil, serta status aktif akun.
 * @param {{ children: React.ReactNode }} props Halaman anak yang berada di dalam grup (authenticated).
 * @returns {Promise<JSX.Element>} Kerangka DashboardShell jika valid, atau redirect ke /login jika ditolak.
 */
export default async function AuthenticatedLayout({ children }) {
  // Pastikan rendering dilakukan dinamis per request agar status sesi selalu akurat
  await connection();
  const { user, profile } = await getCurrentUserWithProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile) {
    redirect("/login?error=unauthorized");
  }

  // Tolak akses akun yang telah dinonaktifkan oleh Owner
  if (profile.is_active === false) {
    redirect("/login?error=inactive");
  }

  return (
    <DashboardShell profile={profile} email={user.email}>
      {children}
    </DashboardShell>
  );
}
