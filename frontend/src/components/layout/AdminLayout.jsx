import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Database,
  ClipboardCheck,
  Users,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Map as MapIcon,
  MapPin,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/pelanggan", label: "Database Pelanggan", icon: Database },
  { to: "/admin/monitoring", label: "Monitoring Survei", icon: ClipboardCheck },
  { to: "/admin/peta", label: "Peta Survei", icon: MapIcon },
  { to: "/admin/users", label: "Manajemen User", icon: Users },
];

const PAGE_TITLES = {
  "/admin": "Dashboard Overview",
  "/admin/pelanggan": "Master Database Pelanggan",
  "/admin/monitoring": "Monitoring Hasil Survei",
  "/admin/peta": "Peta Pemetaan Survei",
  "/admin/users": "Manajemen User & Akses",
};

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const currentTitle = PAGE_TITLES[location.pathname] || "Manajemen Survei Lapangan";

  const handleLogout = () => {
    logout();
    toast.success("Berhasil keluar.");
    navigate("/login");
  };

  const renderLinks = (onClick, isMobile = false) =>
    NAV_ITEMS.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? "bg-gradient-to-r from-primary-600 to-teal-500 text-white shadow-md shadow-teal-950/30"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`
          }
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
        </NavLink>
      );
    });

  return (
    <div className="min-h-screen flex bg-slate-100/80">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-teal-950 text-white transition-all duration-300 shadow-xl ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-primary-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <MapPin className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <p className="text-sm font-bold tracking-tight text-white">SurveiLap</p>
                <p className="text-[11px] text-teal-300/80">Admin Console</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title={collapsed ? "Perlebar sidebar" : "Perkecil sidebar"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 px-3 py-4 space-y-1.5">
          {!collapsed && (
            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Menu Utama
            </p>
          )}
          <nav className="space-y-1">{renderLinks()}</nav>
        </div>

        <div className="p-3 border-t border-white/10 space-y-2">
          {!collapsed && (
            <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {user?.nama?.charAt(0)?.toUpperCase() || "A"}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{user?.nama}</p>
                  <p className="text-[11px] text-slate-400 truncate">@{user?.username} · Admin</p>
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-300 ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
        <aside
          className={`relative w-72 max-w-[85vw] h-full bg-gradient-to-b from-slate-900 via-slate-900 to-teal-950 text-white shadow-2xl flex flex-col transition-transform duration-300 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-primary-600 text-white flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">SurveiLap</p>
                <p className="text-[11px] text-teal-300/80">Admin Console</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 p-3 space-y-1">{renderLinks(() => setMobileOpen(false), true)}</nav>
          <div className="p-3 border-t border-white/10 space-y-2">
            <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs font-semibold text-white">{user?.nama}</p>
              <p className="text-[11px] text-slate-400">@{user?.username} · Admin</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15"
            >
              <LogOut className="w-5 h-5" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900">{currentTitle}</h1>
              <p className="hidden sm:block text-[11px] text-slate-500">
                Sistem Informasi Manajemen Survei Lapangan
              </p>
            </div>
          </div>
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-primary-700 text-white flex items-center justify-center text-xs font-bold">
                {user?.nama?.charAt(0)?.toUpperCase() || <UserCircle2 className="w-4 h-4" />}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                  {user?.nama || "Admin"}
                </p>
                <p className="text-[10px] text-slate-500">@{user?.username}</p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                <div className="px-3.5 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-900 truncate">{user?.nama}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    @{user?.username} · {user?.role === "admin" ? "Administrator" : "Petugas"}
                  </p>
                </div>
                <div className="p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
