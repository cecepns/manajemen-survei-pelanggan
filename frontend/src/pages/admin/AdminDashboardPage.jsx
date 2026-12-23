import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  Database,
  MapPin,
  Sparkles,
  UserCheck,
  Users,
  ArrowRight,
  LayoutDashboard,
} from "lucide-react";
import toast from "react-hot-toast";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { formatDateTime } from "@/utils/formatters";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { StatusBadge } from "@/components/common/StatusBadge";

export const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [recentSurveys, setRecentSurveys] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [statsRes, surveiRes] = await Promise.all([
          request({ url: API_ENDPOINTS.SURVEI.STATS }),
          request({ url: API_ENDPOINTS.SURVEI.LIST, params: { page: 1, limit: 10 } }),
        ]);
        setStats(statsRes.data);
        setRecentSurveys(surveiRes.data || []);
      } catch (err) {
        toast.error(getErrorMessage(err, "Gagal memuat dashboard."));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const cards = [
    {
      label: "Database Pelanggan",
      value: stats?.total_pelanggan ?? 0,
      icon: Database,
      iconBg: "bg-teal-600 text-white",
      accent: "border-t-4 border-t-teal-600",
    },
    {
      label: "Total Survei Masuk",
      value: stats?.total_survei ?? 0,
      icon: ClipboardCheck,
      iconBg: "bg-sky-600 text-white",
      accent: "border-t-4 border-t-sky-600",
    },
    {
      label: "Survei Hari Ini",
      value: stats?.survei_hari_ini ?? 0,
      icon: Sparkles,
      iconBg: "bg-emerald-600 text-white",
      accent: "border-t-4 border-t-emerald-600",
    },
    {
      label: "Pelanggan Baru",
      value: stats?.pelanggan_baru ?? 0,
      icon: UserCheck,
      iconBg: "bg-amber-500 text-white",
      accent: "border-t-4 border-t-amber-500",
    },
    {
      label: "Petugas Aktif",
      value: stats?.total_petugas ?? 0,
      icon: Users,
      iconBg: "bg-indigo-600 text-white",
      accent: "border-t-4 border-t-indigo-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-primary-800 rounded-2xl p-5 sm:p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center flex-shrink-0">
            <LayoutDashboard className="w-6 h-6 text-teal-200" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold">Dashboard Monitoring</h2>
            <p className="text-xs text-teal-100/80 mt-0.5">
              Ringkasan progres survei lapangan, database pelanggan, dan aktivitas petugas
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/pelanggan"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-colors"
          >
            Kelola Database
          </Link>
          <Link
            to="/admin/monitoring"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-slate-900 hover:bg-teal-50 rounded-xl shadow-sm transition-colors"
          >
            Monitoring &amp; Export
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`bg-white rounded-2xl border border-slate-200/90 ${card.accent} p-4 flex items-center justify-between gap-3 shadow-sm hover:shadow-md transition-shadow`}
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : Number(card.value).toLocaleString("id-ID")}
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${card.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Aktivitas Survei Terbaru</h3>
            <p className="text-[11px] text-slate-500">5 hasil survei terakhir yang masuk ke server</p>
          </div>
          <Link
            to="/admin/monitoring"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-800 hover:underline"
          >
            Lihat Semua
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : recentSurveys.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Belum ada data survei masuk.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3 whitespace-nowrap">IDPEL</th>
                  <th className="px-4 py-3 whitespace-nowrap">Pelanggan</th>
                  <th className="px-4 py-3 whitespace-nowrap">Sumber</th>
                  <th className="px-4 py-3 whitespace-nowrap">Petugas</th>
                  <th className="px-4 py-3 whitespace-nowrap">Koordinat</th>
                  <th className="px-4 py-3 whitespace-nowrap">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-sm">
                {recentSurveys.slice(0, 5).map((item) => (
                  <tr key={item.id} className="even:bg-slate-50/40 hover:bg-teal-50/40 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold px-2 py-1 rounded-md bg-slate-100 text-slate-800">
                        {item.idpel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 whitespace-nowrap">{item.nama}</p>
                      <p className="text-xs text-slate-500 truncate max-w-xs">{item.alamat}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge variant={item.is_new_customer ? "warning" : "success"}>
                        {item.is_new_customer ? "Pelanggan Baru" : "Database"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.petugas_nama || "-"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <a
                        href={`https://maps.google.com/?q=${item.latitude},${item.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 text-xs font-medium"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(item.surveyed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
