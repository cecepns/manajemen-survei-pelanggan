import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Modal } from "@/components/common/Modal";
import { AppSelect } from "@/components/common/AppSelect";
import { WilayahSelector } from "@/components/common/WilayahSelector";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { getUploadUrl } from "@/utils/formatters";
import { compressImage } from "@/utils/imageCompressor";

const TARIF_OPTIONS = [
  { value: "R1", label: "R1" },
  { value: "R1M", label: "R1M" },
  { value: "R2", label: "R2" },
  { value: "R3", label: "R3" },
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "S2", label: "S2" },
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

export const EditSurveiModal = ({ isOpen, onClose, initialData, onSuccess }) => {
  const [form, setForm] = useState({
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
    latitude: "",
    longitude: "",
    alamat_tikor: "",
    keterangan: "",
  });
  const [fotos, setFotos] = useState({ foto_meter: null, foto_rumah: null, foto_tambahan: null });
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
        latitude: initialData.latitude ?? "",
        longitude: initialData.longitude ?? "",
        alamat_tikor: initialData.alamat_tikor || "",
        keterangan: initialData.keterangan || "",
      });
      setFotos({ foto_meter: null, foto_rumah: null, foto_tambahan: null });
    }
  }, [initialData, isOpen]);

  const handlePhotoChange = async (field, file) => {
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setFotos((prev) => ({ ...prev, [field]: compressed }));
    } catch {
      setFotos((prev) => ({ ...prev, [field]: file }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.idpel.trim() || !form.nama.trim() || !form.alamat.trim()) {
      toast.error("IDPEL, Nama, dan Alamat wajib diisi.");
      return;
    }
    if (Number.isNaN(Number(form.latitude)) || Number.isNaN(Number(form.longitude))) {
      toast.error("Latitude dan Longitude wajib berupa angka valid.");
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== "") {
        fd.append(k, String(v));
      }
    });
    if (fotos.foto_meter) fd.append("foto_meter", fotos.foto_meter, "foto_meter.jpg");
    if (fotos.foto_rumah) fd.append("foto_rumah", fotos.foto_rumah, "foto_rumah.jpg");
    if (fotos.foto_tambahan) fd.append("foto_tambahan", fotos.foto_tambahan, "foto_tambahan.jpg");

    setSaving(true);
    try {
      await request({
        method: "PUT",
        url: API_ENDPOINTS.SURVEI.DETAIL(initialData.id),
        data: fd,
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Hasil survei berhasil diperbarui.");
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
      title="Edit Hasil Survei"
      subtitle={initialData ? `IDPEL: ${initialData.idpel} · Petugas: ${initialData.petugas_nama || "-"}` : ""}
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
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">No Meter</label>
            <input
              type="text"
              value={form.no_meter}
              onChange={(e) => setForm((p) => ({ ...p, no_meter: e.target.value }))}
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
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Latitude *</label>
            <input
              type="number"
              step="any"
              value={form.latitude}
              onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Longitude *</label>
            <input
              type="number"
              step="any"
              value={form.longitude}
              onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Otomatis dari Tikor</label>
          <textarea
            rows={2}
            value={form.alamat_tikor}
            onChange={(e) => setForm((p) => ({ ...p, alamat_tikor: e.target.value }))}
            className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan Survei</label>
          <textarea
            rows={2}
            value={form.keterangan}
            onChange={(e) => setForm((p) => ({ ...p, keterangan: e.target.value }))}
            className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { key: "foto_meter", label: "Ganti Foto Meter" },
            { key: "foto_rumah", label: "Ganti Foto Rumah" },
            { key: "foto_tambahan", label: "Ganti Foto Tambahan" },
          ].map((slot) => {
            const currentFile = initialData?.[slot.key];
            return (
              <div key={slot.key} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700">{slot.label}</label>
                {currentFile && !fotos[slot.key] && (
                  <img
                    src={getUploadUrl(currentFile)}
                    alt={slot.label}
                    className="w-full h-20 object-cover rounded-lg border border-slate-200"
                  />
                )}
                {fotos[slot.key] && (
                  <p className="text-[11px] text-emerald-700 font-medium truncate">
                    Baru: {fotos[slot.key].name}
                  </p>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoChange(slot.key, e.target.files?.[0])}
                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:bg-primary-50 file:text-primary-700 file:font-medium"
                />
              </div>
            );
          })}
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
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
