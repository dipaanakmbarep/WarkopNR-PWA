/**
 * File ini dibuat untuk: Menyediakan halaman publik /login sebagai gerbang masuk Owner dan Kasir ke sistem POS.
 * Hubungan modul: Membungkus komponen client LoginForm (src/components/auth/login-form.js) di dalam Suspense.
 */

import { Suspense } from "react";
import LoginForm from "@/components/auth/login-form";
import LoginSplashScreen from "@/components/auth/login-splash-screen";

export const metadata = {
  title: "Login — Warkop NR POS",
  description: "Masuk ke sistem Point of Sale Warkop NR",
};

/**
 * Halaman Server Component untuk rute /login dengan Splash Screen animasi kedai kopi, latar dekoratif, dan Suspense boundary.
 * @returns {JSX.Element} Tampilan splash screen beserta form login.
 */
export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden bg-[#FDFBF7] text-[#2C1D11]">
      {/* Background Ambient Radial Glows */}
      <div className="fixed top-1/4 left-1/3 w-[500px] h-[500px] bg-[#DEB887]/25 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-10 right-1/4 w-[450px] h-[450px] bg-[#8B5E34]/12 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed top-10 right-10 w-[350px] h-[350px] bg-[#DEB887]/18 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Alur ketat Splash -> Login (form login baru aktif setelah splash selesai) */}
      <LoginSplashScreen>
        <div className="w-full max-w-md relative z-10 flex justify-center animate-page-luxury">
          <Suspense
            fallback={
              <div className="glass-panel w-full max-w-md h-[460px] rounded-2xl animate-pulse bg-white/80 border border-[#DEB887]/40" />
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </LoginSplashScreen>
    </main>
  );
}

