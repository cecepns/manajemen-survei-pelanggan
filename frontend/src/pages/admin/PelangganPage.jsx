import { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Database, Download, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { formatDaya } from "@/utils/formatters";
import { confirmToast } from "@/utils/confirmToast";
import { useDebounce } from "@/hooks/useDebounce";
import { AppSelect } from "@/components/common/AppSelect";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { Modal } from "@/components/common/Modal";
import { PelangganModal } from "@/components/modals/PelangganModal";
import { ImportPelangganModal } from "@/components/modals/ImportPelangganModal";

const BATCH_LIMIT_OPTIONS = [
  { value: 500, label: "500 data / file" },
  { value: 1000, label: "1.000 data / file (Maks)" },
];

const TARIF_FILTER_OPTIONS = [
  { value: "", label: "Semua Tarif" },
  { value: "R1", label: "R1" },
  { value: "R1M", label: "R1M" },
  { value: "R2", label: "R2" },
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "S2", label: "S2" },
];

export const PelangganPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [tarifFilter, setTarifFilter] = useState(TARIF_FILTER_OPTIONS[0]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadLimit, setDownloadLimit] = useState(BATCH_LIMIT_OPTIONS[0]);
  const [downloadPage, setDownloadPage] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const totalDownloadPages = Math.max(
    1,
    Math.ceil((pagination.total || 0) / (downloadLimit?.value || 500))
  );

  const downloadPageOptions = Array.from({ length: totalDownloadPages }, (_, i) => {
    const p = i + 1;
    const perPage = downloadLimit?.value || 500;
    const from = (p - 1) * perPage + 1;
    const to = Math.min(p * perPage, pagination.total || p * perPage);
    return {
      value: p,
      label: `Halaman ${p} (Data ${from.toLocaleString("id-ID")} - ${to.toLocaleString("id-ID")})`,
    };
  });

  const handleOpenDownloadModal = () => {
    setDownloadPage(downloadPageOptions[0] || { value: 1, label: "Halaman 1" });
    setDownloadOpen(true);
  };

  const handleDownloadDatabase = async () => {
    const targetPage = downloadPage?.value || 1;
    const targetLimit = downloadLimit?.value || 500;
    setDownloading(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.PELANGGAN.DOWNLOAD,
        params: {
          page: targetPage,
          limit: targetLimit,
          search: debouncedSearch,
          tarif: tarifFilter?.value || "",
        },
      });
      const list = res.data || [];
      if (!list.length) {
        toast.error("Tidak ada data pelanggan pada halaman ini.");
        return;
      }

      const startNo = (targetPage - 1) * targetLimit;
      const excelData = list.map((item, idx) => ({
        No: startNo + idx + 1,
        IDPEL: item.idpel,
        "NO METER": item.no_meter || "-",
        NAMA: item.nama,
        PROVINSI: item.provinsi_nama || "-",
        "KABUPATEN/KOTA": item.kabupaten_nama || "-",
        KECAMATAN: item.kecamatan_nama || "-",
        "DESA/KELURAHAN": item.desa_nama || "-",
        ALAMAT: item.alamat,
        TARIF: item.tarif || "-",
        DAYA: item.daya || 0,
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);
      XLSX.utils.book_append_sheet(wb, ws, "Database_Pelanggan");
      XLSX.writeFile(
        wb,
        `database_pelanggan_hal_${targetPage}_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
      toast.success(`Berhasil mendownload ${list.length} data pelanggan (Halaman ${targetPage}).`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mendownload database pelanggan."));
    } finally {
      setDownloading(false);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.PELANGGAN.LIST,
        params: {
          page,
          limit,
          search: debouncedSearch,
          tarif: tarifFilter?.value || "",
        },
      });
      setRows(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memuat data pelanggan."));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, tarifFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, tarifFilter, limit]);

  const handleDeleteAll = () => {
    confirmToast({
      title: "Hapus Semua Database Pelanggan",
      message: `Yakin ingin menghapus seluruh (${pagination.total.toLocaleString("id-ID")}) data master pelanggan? Data hasil survei yang sudah masuk tetap aman.`,
      confirmText: "Ya, Hapus Semua",
      onConfirm: async () => {
        try {
          const res = await request({
            method: "DELETE",
            url: API_ENDPOINTS.PELANGGAN.DELETE_ALL,
          });
          toast.success(res.message || "Seluruh database pelanggan berhasil dihapus.");
          setPage(1);
          fetchData();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  const handleDelete = (item) => {
    confirmToast({
      title: "Hapus Data Pelanggan",
      message: `Hapus pelanggan ${item.nama} (IDPEL: ${item.idpel}) dari database?`,
      onConfirm: async () => {
        try {
          await request({
            method: "DELETE",
            url: API_ENDPOINTS.PELANGGAN.DETAIL(item.id),
          });
          toast.success("Data pelanggan berhasil dihapus.");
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
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Database Pelanggan</h2>
            <p className="text-xs text-slate-500">
              Upload, perbarui, dan kelola master data pelanggan untuk diunduh petugas
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDeleteAll}
            disabled={pagination.total === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded-xl shadow-sm disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            Hapus Semua
          </button>
          <button
            type="button"
            onClick={handleOpenDownloadModal}
            disabled={pagination.total === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-sm disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            Download Excel
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl shadow-sm"
          >
            <Upload className="w-4 h-4 text-primary-700" />
            Upload Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-primary-700 text-white hover:bg-primary-800 rounded-xl shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Pelanggan
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari IDPEL, No Meter, Nama, atau Alamat..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
          <div className="w-full sm:w-48">
            <AppSelect
              options={TARIF_FILTER_OPTIONS}
              value={tarifFilter}
              onChange={(opt) => setTarifFilter(opt || TARIF_FILTER_OPTIONS[0])}
              placeholder="Filter Tarif"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Data pelanggan kosong"
            description="Belum ada pelanggan yang sesuai pencarian atau silakan upload Excel."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5 whitespace-nowrap w-12">No</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">IDPEL</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">No Meter</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Nama Pelanggan</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Alamat</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Tarif / Daya</th>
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
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200/80">
                          {item.idpel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {item.no_meter || "-"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {item.nama}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs" title={item.alamat}>
                        <p className="truncate">{item.alamat}</p>
                        {(item.desa_nama || item.kecamatan_nama) && (
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {[item.desa_nama, item.kecamatan_nama, item.kabupaten_nama, item.provinsi_nama]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800">
                            {item.tarif}
                          </span>
                          <span className="text-xs text-slate-600">{formatDaya(item.daya)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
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

      <PelangganModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingItem}
        onSuccess={fetchData}
      />
      <ImportPelangganModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={fetchData}
      />
      <Modal
        isOpen={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        title="Download Database Pelanggan (Excel)"
        subtitle={`Total ${pagination.total.toLocaleString("id-ID")} data sesuai filter aktif (maks. 1.000 data per file)`}
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Jumlah Data per File
            </label>
            <AppSelect
              options={BATCH_LIMIT_OPTIONS}
              value={downloadLimit}
              onChange={(opt) => {
                const nextLimit = opt || BATCH_LIMIT_OPTIONS[0];
                setDownloadLimit(nextLimit);
                setDownloadPage({ value: 1, label: `Halaman 1 (Data 1 - ${Math.min(nextLimit.value, pagination.total)})` });
              }}
              isSearchable={false}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Pilih Halaman / Bagian
            </label>
            <AppSelect
              options={downloadPageOptions}
              value={downloadPage}
              onChange={setDownloadPage}
              isSearchable={false}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDownloadOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleDownloadDatabase}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {downloading ? "Mengunduh..." : "Download File"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
