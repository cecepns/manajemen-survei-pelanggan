import { useState } from "react";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";

export const ImportPelangganModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleDownloadTemplate = () => {
    const sample = [
      {
        IDPEL: "531001234599",
        "NO METER": "86123450099",
        NAMA: "Contoh Pelanggan",
        ALAMAT: "Jl. Contoh Alamat No. 1",
        TARIF: "R1",
        DAYA: 1300,
      },
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sample);
    XLSX.utils.book_append_sheet(wb, ws, "Template_Pelanggan");
    XLSX.writeFile(wb, "template_database_pelanggan.xlsx");
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Pilih file Excel/CSV terlebih dahulu.");
      return;
    }

    setUploading(true);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "" });

      if (!rawRows.length) {
        toast.error("File Excel kosong.");
        setUploading(false);
        return;
      }

      const rows = rawRows.map((raw) => {
        const normalized = {};
        for (const key of Object.keys(raw)) {
          normalized[key.trim().toLowerCase().replace(/\s+/g, "_")] = raw[key];
        }
        return {
          idpel: String(normalized.idpel || normalized.id_pel || normalized.id_pelanggan || "").trim(),
          no_meter: String(normalized.no_meter || normalized.nometer || normalized.nomor_meter || "").trim(),
          nama: String(normalized.nama || normalized.nama_pelanggan || "").trim(),
          alamat: String(normalized.alamat || "").trim(),
          tarif: String(normalized.tarif || "R1").trim(),
          daya: parseInt(normalized.daya, 10) || 0,
        };
      });

      const res = await request({
        method: "POST",
        url: API_ENDPOINTS.PELANGGAN.IMPORT,
        data: { rows },
      });
      toast.success(res.message || "Database pelanggan berhasil diunggah.");
      setFile(null);
      onSuccess?.();
      onClose?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal membaca atau mengimpor file Excel."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload / Update Database Pelanggan"
      subtitle="Import file Excel (.xlsx, .xls) atau CSV. Data dengan IDPEL sama akan otomatis diperbarui."
    >
      <form onSubmit={handleUpload} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-teal-900">
            <FileSpreadsheet className="w-5 h-5 text-teal-700 flex-shrink-0" />
            <span>Gunakan format kolom: IDPEL, NO METER, NAMA, ALAMAT, TARIF, DAYA.</span>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-teal-700 border border-teal-300 rounded-lg hover:bg-teal-100 flex-shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </button>
        </div>

        <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl hover:border-primary-500 hover:bg-slate-50 cursor-pointer transition-colors">
          <Upload className="w-8 h-8 text-slate-400 mb-2" />
          <span className="text-sm font-medium text-slate-700">
            {file ? file.name : "Klik untuk memilih file Excel / CSV"}
          </span>
          <span className="text-xs text-slate-400 mt-1">Format .xlsx, .xls, atau .csv</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
          />
        </label>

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
            disabled={uploading || !file}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-700 hover:bg-primary-800 rounded-lg disabled:opacity-60"
          >
            {uploading ? "Memproses..." : "Upload & Proses"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
