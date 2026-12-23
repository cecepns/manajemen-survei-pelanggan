import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { Modal } from "@/components/common/Modal";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";

export const VerifySurveiModal = ({ isOpen, onClose, initialData, onSuccess }) => {
  const [isVerified, setIsVerified] = useState(true);
  const [keteranganAdmin, setKeteranganAdmin] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setIsVerified(initialData.is_verified ? true : true);
      setKeteranganAdmin(initialData.keterangan_admin || "");
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await request({
        method: "PUT",
        url: API_ENDPOINTS.SURVEI.VERIFY(initialData.id),
        data: {
          is_verified: isVerified,
          keterangan_admin: keteranganAdmin,
        },
      });
      toast.success(res.message || "Status verifikasi berhasil disimpan.");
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
      title="Verifikasi Admin"
      subtitle={initialData ? `${initialData.nama} (IDPEL: ${initialData.idpel})` : ""}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {initialData && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Alamat Database / Manual</span>
              <p className="text-slate-800 mt-0.5">{initialData.alamat || "-"}</p>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="text-[11px] font-semibold text-teal-700 uppercase">Alamat Otomatis Tikor (GPS)</span>
              <p className="text-slate-800 mt-0.5">{initialData.alamat_tikor || "-"}</p>
            </div>
          </div>
        )}

        <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-teal-50/40 transition-colors">
          <input
            type="checkbox"
            checked={isVerified}
            onChange={(e) => setIsVerified(e.target.checked)}
            className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
          />
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-5 h-5 ${isVerified ? "text-emerald-600" : "text-slate-400"}`} />
            <div>
              <p className="text-sm font-semibold text-slate-900">Sudah Diverifikasi</p>
              <p className="text-[11px] text-slate-500">Centang jika hasil survei sudah valid</p>
            </div>
          </div>
        </label>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Keterangan Admin
          </label>
          <textarea
            rows={3}
            value={keteranganAdmin}
            onChange={(e) => setKeteranganAdmin(e.target.value)}
            placeholder="Catatan verifikasi admin (opsional)..."
            className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-primary-600"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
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
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Verifikasi"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
