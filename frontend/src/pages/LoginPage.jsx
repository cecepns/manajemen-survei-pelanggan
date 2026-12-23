import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Download, Eye, EyeOff, Lock, Smartphone, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/utils/request";
import { Modal } from "@/components/common/Modal";

export const LoginPage = () => {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (standalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast.success("Aplikasi SurveiLap berhasil terpasang!");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/petugas"} replace />;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setInstallHelpOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      toast.error("Username dan password wajib diisi.");
      return;
    }

    try {
      const loggedUser = await login({
        username: form.username.trim(),
        password: form.password,
      });
      toast.success(`Selamat datang, ${loggedUser.nama}!`);
      navigate(loggedUser.role === "admin" ? "/admin" : "/petugas", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Login gagal."));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-100 p-4 pb-24">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/pwa-192x192.svg"
            alt="Logo SurveiLap"
            className="w-14 h-14 aspect-square object-contain flex-shrink-0 rounded-2xl shadow-md mb-3"
          />
          <h1 className="text-xl font-bold text-slate-900">Manajemen Survei Lapangan</h1>
          <p className="text-xs text-slate-500 mt-1">
            Masuk sebagai Admin (Web) atau Petugas (Android PWA)
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Username atau Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                placeholder="Masukkan username"
                className="w-full h-11 pl-10 pr-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-600/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Masukkan password"
                className="w-full h-11 pl-10 pr-10 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-600/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Masuk Aplikasi"}
          </button>
        </form>

        <div className="mt-6 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-700">Akun Demo:</p>
          <p>Admin: <code className="text-primary-700 font-medium">admin</code> / <code className="text-primary-700 font-medium">admin123</code></p>
          <p>Petugas: <code className="text-primary-700 font-medium">petugas1</code> / <code className="text-primary-700 font-medium">petugas123</code></p>
        </div>
      </div>

      {/* Floating PWA Install Button */}
      {!isInstalled && (
        <button
          type="button"
          onClick={handleInstallClick}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-xl border border-white/15 transition-transform active:scale-95"
        >
          <img
            src="/pwa-192x192.svg"
            alt="SurveiLap"
            className="w-8 h-8 aspect-square object-contain flex-shrink-0 rounded-lg"
          />
          <div className="text-left leading-tight">
            <span className="block text-xs font-bold">Install Aplikasi</span>
            <span className="block text-[10px] text-teal-300">Mode Android / PWA</span>
          </div>
          <Download className="w-4 h-4 text-teal-300 flex-shrink-0 ml-0.5" />
        </button>
      )}

      {/* Fallback Install Guide Modal */}
      <Modal
        isOpen={installHelpOpen}
        onClose={() => setInstallHelpOpen(false)}
        title="Install Aplikasi SurveiLap"
        subtitle="Pasang di layar utama Android atau Desktop untuk akses cepat & offline"
        size="sm"
      >
        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900">
            <Smartphone className="w-5 h-5 text-teal-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Android (Chrome):</p>
              <p className="mt-0.5">
                Ketuk ikon titik tiga (⋮) di pojok kanan atas Chrome, lalu pilih{" "}
                <strong>Install app</strong> atau <strong>Tambahkan ke layar utama</strong>.
              </p>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-800">iOS (Safari):</p>
            <p className="mt-0.5">
              Ketuk ikon <strong>Bagikan (Share)</strong> di bawah layar, lalu pilih{" "}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
