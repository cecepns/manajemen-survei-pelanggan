import { useCallback, useEffect, useState } from "react";
import { KeyRound, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { confirmToast } from "@/utils/confirmToast";
import { useDebounce } from "@/hooks/useDebounce";
import { AppSelect } from "@/components/common/AppSelect";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { UserModal } from "@/components/modals/UserModal";
import { ResetPasswordModal } from "@/components/modals/ResetPasswordModal";

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "Semua Role" },
  { value: "petugas", label: "Petugas" },
  { value: "admin", label: "Admin" },
];

export const UsersPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [roleFilter, setRoleFilter] = useState(ROLE_FILTER_OPTIONS[0]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.USERS.LIST,
        params: {
          page,
          limit,
          search: debouncedSearch,
          role: roleFilter?.value || "",
        },
      });
      setRows(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memuat data user."));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, roleFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, limit]);

  const handleDelete = (item) => {
    confirmToast({
      title: "Hapus Akun User",
      message: `Hapus akun ${item.nama} (@${item.username})?`,
      onConfirm: async () => {
        try {
          await request({
            method: "DELETE",
            url: API_ENDPOINTS.USERS.DETAIL(item.id),
          });
          toast.success("User berhasil dihapus.");
          fetchData();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-700 border border-primary-100 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Manajemen User &amp; Reset Password</h2>
            <p className="text-xs text-slate-500">
              Kelola akun Admin dan Petugas Lapangan serta reset password jika lupa
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-primary-700 text-white hover:bg-primary-800 rounded-xl shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah User
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, username, email, atau No HP..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div className="w-full sm:w-48">
            <AppSelect
              options={ROLE_FILTER_OPTIONS}
              value={roleFilter}
              onChange={(opt) => setRoleFilter(opt || ROLE_FILTER_OPTIONS[0])}
              isSearchable={false}
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : rows.length === 0 ? (
          <EmptyState title="User tidak ditemukan" description="Belum ada akun yang sesuai filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5 whitespace-nowrap w-12">No</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Nama Lengkap</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Username</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Kontak</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Role</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-sm">
                {rows.map((item, idx) => {
                  const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;
                  return (
                    <tr key={item.id} className="even:bg-slate-50/50 hover:bg-teal-50/40 transition-colors">
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500 whitespace-nowrap">
                        {rowNum}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {item.nama}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80">
                          @{item.username}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{item.no_hp || "-"}</p>
                        <p className="text-slate-400">{item.email || ""}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge variant={item.role === "admin" ? "info" : "neutral"}>
                          {item.role === "admin" ? "Admin" : "Petugas"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge variant={item.is_active ? "success" : "danger"}>
                          {item.is_active ? "Aktif" : "Nonaktif"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setResetTarget(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/70 rounded-lg"
                            title="Reset Password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-primary-700 hover:bg-teal-50 rounded-lg"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pagination.page}
          limit={pagination.limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      </div>

      <UserModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingItem}
        onSuccess={fetchData}
      />
      <ResetPasswordModal
        isOpen={!!resetTarget}
        onClose={() => setResetTarget(null)}
        userTarget={resetTarget}
      />
    </div>
  );
};
