import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Modal } from "@/components/common/Modal";
import { AppSelect } from "@/components/common/AppSelect";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";

const ROLE_OPTIONS = [
  { value: "petugas", label: "Petugas Lapangan" },
  { value: "admin", label: "Administrator" },
];

const STATUS_OPTIONS = [
  { value: 1, label: "Aktif" },
  { value: 0, label: "Nonaktif" },
];

const INITIAL_FORM = {
  nama: "",
  username: "",
  email: "",
  no_hp: "",
  role: "petugas",
  is_active: 1,
  password: "",
};

export const UserModal = ({ isOpen, onClose, initialData, onSuccess }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        nama: initialData.nama || "",
        username: initialData.username || "",
        email: initialData.email || "",
        no_hp: initialData.no_hp || "",
        role: initialData.role || "petugas",
        is_active: initialData.is_active ? 1 : 0,
        password: "",
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.username.trim()) {
      toast.error("Nama dan username wajib diisi.");
      return;
    }
    if (!initialData && form.password.length < 6) {
      toast.error("Password minimal 6 karakter.");
      return;
    }

    setSaving(true);
    try {
      if (initialData?.id) {
        const { password, ...payload } = form;
        await request({
          method: "PUT",
          url: API_ENDPOINTS.USERS.DETAIL(initialData.id),
          data: payload,
        });
        toast.success("Data user berhasil diperbarui.");
      } else {
        await request({
          method: "POST",
          url: API_ENDPOINTS.USERS.LIST,
          data: form,
        });
        toast.success("User baru berhasil ditambahkan.");
      }
      onSuccess?.();
      onClose?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? "Edit Akun User" : "Tambah User Baru"}
      subtitle="Kelola akun Admin atau Petugas Lapangan"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap *</label>
            <input
              type="text"
              value={form.nama}
              onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))}
              placeholder="Nama petugas / admin"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Username *</label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
              placeholder="username_unik"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="opsional@email.com"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">No. HP / WhatsApp</label>
            <input
              type="text"
              value={form.no_hp}
              onChange={(e) => setForm((p) => ({ ...p, no_hp: e.target.value }))}
              placeholder="08xxxxxxxxxx"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
            <AppSelect
              options={ROLE_OPTIONS}
              value={ROLE_OPTIONS.find((o) => o.value === form.role)}
              onChange={(opt) => setForm((p) => ({ ...p, role: opt?.value || "petugas" }))}
              isSearchable={false}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status Akun</label>
            <AppSelect
              options={STATUS_OPTIONS}
              value={STATUS_OPTIONS.find((o) => o.value === form.is_active)}
              onChange={(opt) => setForm((p) => ({ ...p, is_active: opt?.value ?? 1 }))}
              isSearchable={false}
            />
          </div>
        </div>

        {!initialData && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password Awal *</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Minimal 6 karakter"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-700 hover:bg-primary-800 rounded-lg disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Tambah User"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
