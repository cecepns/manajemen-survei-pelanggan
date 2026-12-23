import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ClipboardList, History, LogOut, Map as MapIcon, MapPin, Wifi, WifiOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import toast from "react-hot-toast";

export const PetugasLayout = () => {
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success("Berhasil keluar.");
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-20">
      <header className="sticky top-0 z-30 bg-primary-800 text-white shadow-sm">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-primary-200" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold">SurveiLap</p>
              <p className="text-[11px] text-primary-200 truncate max-w-[140px]">{user?.nama}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                isOnline ? "bg-emerald-500/20 text-emerald-100" : "bg-amber-500/30 text-amber-100"
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? "Online" : "Offline"}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-primary-100 hover:bg-white/10 transition-colors"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-4">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-lg">
        <div className="max-w-2xl mx-auto grid grid-cols-3 h-16">
          <NavLink
            to="/petugas"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                isActive ? "text-primary-700" : "text-slate-500 hover:text-slate-800"
              }`
            }
          >
            <ClipboardList className="w-5 h-5" />
            <span>Survei</span>
          </NavLink>
          <NavLink
            to="/petugas/peta"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                isActive ? "text-primary-700" : "text-slate-500 hover:text-slate-800"
              }`
            }
          >
            <MapIcon className="w-5 h-5" />
            <span>Peta</span>
          </NavLink>
          <NavLink
            to="/petugas/riwayat"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                isActive ? "text-primary-700" : "text-slate-500 hover:text-slate-800"
              }`
            }
          >
            <History className="w-5 h-5" />
            <span>Riwayat</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
};
