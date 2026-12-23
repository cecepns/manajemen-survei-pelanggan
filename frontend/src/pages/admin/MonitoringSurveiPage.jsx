import { useCallback, useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Image as ImageIcon,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { formatDateParam, formatDateTime, formatDaya, getUploadUrl } from "@/utils/formatters";
import { confirmToast } from "@/utils/confirmToast";
import { useDebounce } from "@/hooks/useDebounce";
import { AppSelect } from "@/components/common/AppSelect";
import { AppDatePicker } from "@/components/common/AppDatePicker";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ImageLightbox } from "@/components/common/ImageLightbox";
import { Modal } from "@/components/common/Modal";
import { EditSurveiModal } from "@/components/modals/EditSurveiModal";
import { VerifySurveiModal } from "@/components/modals/VerifySurveiModal";

const CUSTOMER_TYPE_OPTIONS = [
  { value: "", label: "Semua Sumber Data" },
  { value: "0", label: "Dari Database" },
  { value: "1", label: "Pelanggan Baru (Lapangan)" },
];

export const MonitoringSurveiPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [petugasFilter, setPetugasFilter] = useState(null);
  const [typeFilter, setTypeFilter] = useState(CUSTOMER_TYPE_OPTIONS[0]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [lightbox, setLightbox] = useState({ url: "", title: "" });
  const [detailItem, setDetailItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [verifyItem, setVerifyItem] = useState(null);

  const loadPetugasOptions = async (inputValue) => {
    try {
      const res = await request({
        url: API_ENDPOINTS.USERS.OPTIONS,
        params: { search: inputValue, role: "petugas" },
      });
      return res.data || [];
    } catch {
      return [];
    }
  };

  const buildFilterParams = useCallback(
    () => ({
      search: debouncedSearch,
      petugas_id: petugasFilter?.value || "",
      is_new_customer: typeFilter?.value ?? "",
      start_date: formatDateParam(startDate),
      end_date: formatDateParam(endDate),
    }),
    [debouncedSearch, petugasFilter, typeFilter, startDate, endDate]
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.SURVEI.LIST,
        params: {
          page,
          limit,
          ...buildFilterParams(),
        },
      });
      setRows(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memuat data survei."));
    } finally {
      setLoading(false);
    }
  }, [page, limit, buildFilterParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, petugasFilter, typeFilter, startDate, endDate, limit]);

  const hasActiveFilters =
    Boolean(search) || Boolean(petugasFilter) || Boolean(typeFilter?.value) || Boolean(startDate) || Boolean(endDate);

  const resetFilters = () => {
    setSearch("");
    setPetugasFilter(null);
    setTypeFilter(CUSTOMER_TYPE_OPTIONS[0]);
    setStartDate(null);
    setEndDate(null);
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.SURVEI.EXPORT,
        params: buildFilterParams(),
      });
      const exportRows = res.data || [];
      if (!exportRows.length) {
        toast.error("Tidak ada data survei untuk diekspor.");
        return;
      }

      const excelData = exportRows.map((row, idx) => ({
        No: idx + 1,
        "Tanggal Survei": row.surveyed_at ? formatDateTime(row.surveyed_at) : "-",
        Petugas: row.petugas_nama || row.petugas_username || "-",
        Status: row.is_new_customer ? "Pelanggan Baru" : "Database",
        IDPEL: row.idpel,
        "No Meter": row.no_meter || "-",
        Nama: row.nama,
        Alamat: row.alamat,
        Tarif: row.tarif || "-",
        Daya: row.daya || 0,
        Latitude: Number(row.latitude),
        Longitude: Number(row.longitude),
        "Link Maps": `https://maps.google.com/?q=${row.latitude},${row.longitude}`,
        "Alamat Tikor": row.alamat_tikor || "-",
        "Akurasi GPS (m)": row.akurasi_gps || "-",
        Keterangan: row.keterangan || "-",
        "Verifikasi Admin": row.is_verified ? "Terverifikasi" : "Belum Verifikasi",
        "Keterangan Admin": row.keterangan_admin || "-",
        "Foto Meter": row.foto_meter ? getUploadUrl(row.foto_meter) : "-",
        "Foto Rumah": row.foto_rumah ? getUploadUrl(row.foto_rumah) : "-",
        "Foto Tambahan": row.foto_tambahan ? getUploadUrl(row.foto_tambahan) : "-",
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);
      XLSX.utils.book_append_sheet(wb, ws, "Hasil_Survei");
      XLSX.writeFile(wb, `hasil_survei_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success("Hasil survei berhasil diekspor ke Excel.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengekspor Excel."));
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = (item) => {
    confirmToast({
      title: "Hapus Hasil Survei",
      message: `Hapus hasil survei pelanggan ${item.nama} (${item.idpel})?`,
      onConfirm: async () => {
        try {
          await request({
            method: "DELETE",
            url: API_ENDPOINTS.SURVEI.DETAIL(item.id),
          });
          toast.success("Data survei berhasil dihapus.");
          fetchData();
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      },
    });
  };

  const getPhotos = (item) =>
    [
      { label: "Foto Meter", file: item?.foto_meter },
      { label: "Foto Rumah", file: item?.foto_rumah },
      { label: "Foto Tambahan", file: item?.foto_tambahan },
    ].filter((p) => p.file);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-700 border border-primary-100 flex items-center justify-center flex-shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Monitoring Pelaksanaan Survei</h2>
            <p className="text-xs text-slate-500">
              Pantau hasil survei lapangan, foto dokumentasi, titik koordinat, dan download Excel
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-sm transition-colors disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {exporting ? "Mengekspor..." : "Download Excel"}
        </button>
      </div>

      {/* Filter & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari IDPEL / Nama / Ket..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
              />
            </div>

            <AppSelect
              async
              loadOptions={loadPetugasOptions}
              value={petugasFilter}
              onChange={setPetugasFilter}
              placeholder="Filter Petugas (API)..."
              isClearable
            />

            <AppSelect
              options={CUSTOMER_TYPE_OPTIONS}
              value={typeFilter}
              onChange={(opt) => setTypeFilter(opt || CUSTOMER_TYPE_OPTIONS[0])}
              isSearchable={false}
            />

            <AppDatePicker
              selected={startDate}
              onChange={setStartDate}
              maxDate={endDate || undefined}
              placeholder="Dari Tanggal"
            />

            <AppDatePicker
              selected={endDate}
              onChange={setEndDate}
              minDate={startDate || undefined}
              placeholder="Sampai Tanggal"
            />
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-primary-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Semua Filter
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Belum ada hasil survei"
            description="Tidak ditemukan hasil survei yang sesuai dengan filter saat ini."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5 whitespace-nowrap w-12">No</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">IDPEL &amp; No Meter</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Pelanggan</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Tarif / Daya</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Petugas &amp; Waktu</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Titik Koordinat</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Foto</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Keterangan</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Verifikasi Admin</th>
                  <th className="px-4 py-3.5 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-sm">
                {rows.map((item, idx) => {
                  const photos = getPhotos(item);
                  const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;

                  return (
                    <tr
                      key={item.id}
                      className="even:bg-slate-50/50 hover:bg-teal-50/40 transition-colors align-middle"
                    >
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500 whitespace-nowrap">
                        {rowNum}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200/80">
                          {item.idpel}
                        </span>
                        <p className="font-mono text-[11px] text-slate-500 mt-1">
                          Meter: {item.no_meter || "-"}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 min-w-[210px] max-w-[260px]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 truncate" title={item.nama}>
                            {item.nama}
                          </span>
                          <StatusBadge variant={item.is_new_customer ? "warning" : "success"}>
                            {item.is_new_customer ? "Baru" : "DB"}
                          </StatusBadge>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5" title={item.alamat}>
                          {item.alamat}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800">
                            {item.tarif || "-"}
                          </span>
                          <span className="text-xs text-slate-600">{formatDaya(item.daya)}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-xs font-semibold text-slate-800">{item.petugas_nama || "-"}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{formatDateTime(item.surveyed_at)}</p>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <a
                          href={`https://maps.google.com/?q=${item.latitude},${item.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 text-xs font-medium border border-teal-200/60 transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          {Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}
                        </a>
                        {item.akurasi_gps && (
                          <p className="text-[11px] text-slate-400 mt-1">
                            Akurasi: ±{Math.round(item.akurasi_gps)}m
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {photos.length === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-400 text-[11px]">
                            <ImageIcon className="w-3.5 h-3.5" /> Kosong
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {photos.map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() =>
                                  setLightbox({ url: getUploadUrl(p.file), title: `${p.label} — ${item.nama}` })
                                }
                                className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 hover:ring-2 hover:ring-primary-500 transition-all"
                                title={p.label}
                              >
                                <img
                                  src={getUploadUrl(p.file)}
                                  alt={p.label}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 min-w-[180px] max-w-[230px]">
                        <p className="text-xs text-slate-600 line-clamp-2" title={item.keterangan || ""}>
                          {item.keterangan || "-"}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 min-w-[170px] max-w-[220px]">
                        <button
                          type="button"
                          onClick={() => setVerifyItem(item)}
                          className="text-left group"
                          title="Klik untuk ubah verifikasi admin"
                        >
                          {item.is_verified ? (
                            <StatusBadge variant="success">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Terverifikasi
                            </StatusBadge>
                          ) : (
                            <StatusBadge variant="neutral">
                              <Clock className="w-3.5 h-3.5" />
                              Belum Verifikasi
                            </StatusBadge>
                          )}
                          {item.keterangan_admin && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 group-hover:text-slate-700">
                              {item.keterangan_admin}
                            </p>
                          )}
                        </button>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setVerifyItem(item)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              item.is_verified
                                ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100"
                                : "text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                            }`}
                            title="Verifikasi Admin"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="p-1.5 text-slate-500 hover:text-primary-700 hover:bg-teal-50 rounded-lg transition-colors"
                            title="Lihat Detail"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Edit Hasil Survei"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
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

      {/* Detail Modal */}
      <Modal
        isOpen={!!detailItem}
        onClose={() => setDetailItem(null)}
        title="Detail Hasil Survei"
        subtitle={detailItem ? `IDPEL: ${detailItem.idpel} · ${formatDateTime(detailItem.surveyed_at)}` : ""}
        size="lg"
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500">Nama Pelanggan</span>
                <p className="font-semibold text-slate-900 mt-0.5">{detailItem.nama}</p>
              </div>
              <div>
                <span className="text-slate-500">Sumber Data</span>
                <div className="mt-0.5">
                  <StatusBadge variant={detailItem.is_new_customer ? "warning" : "success"}>
                    {detailItem.is_new_customer ? "Pelanggan Baru" : "Database Master"}
                  </StatusBadge>
                </div>
              </div>
              <div>
                <span className="text-slate-500">IDPEL / No Meter</span>
                <p className="font-mono font-semibold text-slate-800 mt-0.5">
                  {detailItem.idpel} / {detailItem.no_meter || "-"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Tarif / Daya</span>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {detailItem.tarif || "-"} / {formatDaya(detailItem.daya)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Wilayah (Provinsi / Kab / Kec / Desa)</span>
                <p className="text-slate-800 mt-0.5">
                  {[detailItem.desa_nama, detailItem.kecamatan_nama, detailItem.kabupaten_nama, detailItem.provinsi_nama]
                    .filter(Boolean)
                    .join(", ") || "-"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Alamat Lengkap</span>
                <p className="text-slate-800 mt-0.5">{detailItem.alamat}</p>
              </div>
              <div>
                <span className="text-slate-500">Petugas Survei</span>
                <p className="font-semibold text-slate-800 mt-0.5">{detailItem.petugas_nama || "-"}</p>
              </div>
              <div>
                <span className="text-slate-500">Titik Koordinat</span>
                <p className="mt-0.5">
                  <a
                    href={`https://maps.google.com/?q=${detailItem.latitude},${detailItem.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary-700 font-semibold hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {detailItem.latitude}, {detailItem.longitude}
                  </a>
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Alamat Otomatis dari Tikor</span>
                <p className="text-slate-800 mt-0.5">{detailItem.alamat_tikor || "-"}</p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Keterangan</span>
                <p className="text-slate-800 mt-0.5">{detailItem.keterangan || "-"}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Foto Dokumentasi</p>
              {getPhotos(detailItem).length === 0 ? (
                <p className="text-xs text-slate-400">Tidak ada foto dokumentasi.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {getPhotos(detailItem).map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setLightbox({ url: getUploadUrl(p.file), title: `${p.label} — ${detailItem.nama}` })
                      }
                      className="group text-left rounded-xl overflow-hidden border border-slate-200 hover:ring-2 hover:ring-primary-500"
                    >
                      <img
                        src={getUploadUrl(p.file)}
                        alt={p.label}
                        className="w-full h-36 object-cover"
                      />
                      <p className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-50">
                        {p.label}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ImageLightbox
        imageUrl={lightbox.url}
        title={lightbox.title}
        onClose={() => setLightbox({ url: "", title: "" })}
      />
      <EditSurveiModal
        isOpen={!!editingItem}
        onClose={() => setEditingItem(null)}
        initialData={editingItem}
        onSuccess={fetchData}
      />
      <VerifySurveiModal
        isOpen={!!verifyItem}
        onClose={() => setVerifyItem(null)}
        initialData={verifyItem}
        onSuccess={fetchData}
      />
    </div>
  );
};
