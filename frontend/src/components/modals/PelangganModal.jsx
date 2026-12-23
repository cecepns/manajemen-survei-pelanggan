import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Modal } from "@/components/common/Modal";
import { AppSelect } from "@/components/common/AppSelect";
import { WilayahSelector } from "@/components/common/WilayahSelector";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";

const TARIF_OPTIONS = [
  { value: "R1", label: "R1 (Rumah Tangga)" },
  { value: "R1M", label: "R1M (Rumah Tangga Mampu)" },
  { value: "R2", label: "R2 (Rumah Tangga Menengah)" },
  { value: "R3", label: "R3 (Rumah Tangga Besar)" },
  { value: "B1", label: "B1 (Bisnis Kecil)" },
  { value: "B2", label: "B2 (Bisnis Menengah)" },
  { value: "S2", label: "S2 (Sosial)" },
];

const DAYA_OPTIONS = [
  { value: 450, label: "450 VA" },
  { value: 900, label: "900 VA" },
  { value: 1300, label: "1.300 VA" },
  { value: 2200, label: "2.200 VA" },
  { value: 3500, label: "3.500 VA" },
  { value: 5500, label: "5.500 VA" },
  { value: 7700, label: "7.700 VA" },
  { value: 11000, label: "11.000 VA" },
];

const INITIAL_FORM = {
  idpel: "",
  no_meter: "",
  nama: "",
  provinsi_kode: "",
  provinsi_nama: "",
  kabupaten_kode: "",
  kabupaten_nama: "",
  kecamatan_kode: "",
  kecamatan_nama: "",
  desa_kode: "",
  desa_nama: "",
  alamat: "",
  tarif: "R1",
  daya: 900,
};

export const PelangganModal = ({ isOpen, onClose, initialData, onSuccess }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        idpel: initialData.idpel || "",
        no_meter: initialData.no_meter || "",
        nama: initialData.nama || "",
        provinsi_kode: initialData.provinsi_kode || "",
        provinsi_nama: initialData.provinsi_nama || "",
        kabupaten_kode: initialData.kabupaten_kode || "",
        kabupaten_nama: initialData.kabupaten_nama || "",
        kecamatan_kode: initialData.kecamatan_kode || "",
        kecamatan_nama: initialData.kecamatan_nama || "",
        desa_kode: initialData.desa_kode || "",
        desa_nama: initialData.desa_nama || "",
        alamat: initialData.alamat || "",
        tarif: initialData.tarif || "R1",
        daya: Number(initialData.daya) || 900,
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.idpel.trim() || !form.nama.trim() || !form.alamat.trim()) {
      toast.error("IDPEL, Nama, dan Alamat wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      if (initialData?.id) {
        await request({
          method: "PUT",
          url: API_ENDPOINTS.PELANGGAN.DETAIL(initialData.id),
          data: form,
        });
        toast.success("Data pelanggan berhasil diperbarui.");
      } else {
        await request({
          method: "POST",
          url: API_ENDPOINTS.PELANGGAN.LIST,
          data: form,
        });
        toast.success("Data pelanggan berhasil ditambahkan.");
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
      title={initialData ? "Edit Data Pelanggan" : "Tambah Pelanggan Baru"}
      subtitle="Master database pelanggan untuk kebutuhan survei lapangan"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">IDPEL *</label>
            <input
              type="text"
              value={form.idpel}
              onChange={(e) => setForm((p) => ({ ...p, idpel: e.target.value }))}
              placeholder="Contoh: 531001234501"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">No Meter</label>
            <input
              type="text"
              value={form.no_meter}
              onChange={(e) => setForm((p) => ({ ...p, no_meter: e.target.value }))}
              placeholder="Contoh: 86123450001"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Nama Pelanggan *</label>
          <input
            type="text"
            value={form.nama}
            onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))}
            placeholder="Nama lengkap pelanggan"
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
          />
        </div>

        <WilayahSelector
          value={form}
          onChange={(updated) => setForm((p) => ({ ...p, ...updated }))}
        />

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Lengkap *</label>
          <textarea
            rows={2}
            value={form.alamat}
            onChange={(e) => setForm((p) => ({ ...p, alamat: e.target.value }))}
            placeholder="Nama jalan, nomor rumah, RT/RW, patokan..."
            className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tarif</label>
            <AppSelect
              options={TARIF_OPTIONS}
              value={TARIF_OPTIONS.find((o) => o.value === form.tarif) || { value: form.tarif, label: form.tarif }}
              onChange={(opt) => setForm((p) => ({ ...p, tarif: opt?.value || "R1" }))}
              menuPlacement="top"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Daya (VA)</label>
            <AppSelect
              options={DAYA_OPTIONS}
              value={
                DAYA_OPTIONS.find((o) => o.value === Number(form.daya)) || {
                  value: Number(form.daya),
                  label: `${form.daya} VA`,
                }
              }
              onChange={(opt) => setForm((p) => ({ ...p, daya: opt?.value || 900 }))}
              menuPlacement="top"
            />
          </div>
        </div>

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
            {saving ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Tambah Pelanggan"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
