import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, MapPin, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/utils/request";

export const LoginPage = () => {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/petugas"} replace />;
  }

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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary-700 text-white flex items-center justify-center shadow-md mb-3">
            <MapPin className="w-6 h-6" />
          </div>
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
    </div>
  );
};
