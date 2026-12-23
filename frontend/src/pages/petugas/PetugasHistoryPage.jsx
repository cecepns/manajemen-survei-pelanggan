import { useCallback, useEffect, useState } from "react";
import { CloudUpload, MapPin, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { formatDateParam, formatDateTime, getUploadUrl } from "@/utils/formatters";
import { getPendingSurveys, removePendingSurvey } from "@/utils/offlineDb";
import { useDebounce } from "@/hooks/useDebounce";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { AppDatePicker } from "@/components/common/AppDatePicker";
import { AppSelect } from "@/components/common/AppSelect";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ImageLightbox } from "@/components/common/ImageLightbox";

const TYPE_OPTIONS = [
  { value: "", label: "Semua Tipe" },
  { value: "0", label: "Database" },
  { value: "1", label: "Pelanggan Baru" },
];

export const PetugasHistoryPage = () => {
  const isOnline = useOnlineStatus();
  const [pendingList, setPendingList] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [typeFilter, setTypeFilter] = useState(TYPE_OPTIONS[0]);
  const [startDate, setStartDate] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [lightbox, setLightbox] = useState({ url: "", title: "" });

  const loadPending = useCallback(async () => {
    const list = await getPendingSurveys();
    setPendingList(list || []);
  }, []);

  const fetchServerHistory = useCallback(async () => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.SURVEI.LIST,
        params: {
          page,
          limit,
          search: debouncedSearch,
          is_new_customer: typeFilter?.value ?? "",
          start_date: formatDateParam(startDate),
        },
      });
      setRows(res.data || []);
      setPagination(res.pagination || { page: 1, limit, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memuat riwayat survei."));
    } finally {
      setLoading(false);
    }
  }, [isOnline, page, limit, debouncedSearch, typeFilter, startDate]);

  useEffect(() => {
    loadPending();
    fetchServerHistory();
  }, [loadPending, fetchServerHistory]);

  const handleSyncAll = async () => {
    if (!isOnline) {
      toast.error("Anda sedang offline.");
      return;
    }
    setSyncing(true);
    try {
      for (const item of pendingList) {
        const fd = new FormData();
        fd.append("client_uid", item.client_uid);
        fd.append("is_new_customer", item.is_new_customer ? "1" : "0");
        if (item.pelanggan_id) fd.append("pelanggan_id", String(item.pelanggan_id));
        fd.append("idpel", item.idpel);
        if (item.no_meter) fd.append("no_meter", item.no_meter);
        fd.append("nama", item.nama);
        fd.append("alamat", item.alamat);
        if (item.tarif) fd.append("tarif", item.tarif);
        if (item.daya) fd.append("daya", String(item.daya));
        fd.append("latitude", String(item.latitude));
        fd.append("longitude", String(item.longitude));
        if (item.akurasi_gps) fd.append("akurasi_gps", String(item.akurasi_gps));
        if (item.keterangan) fd.append("keterangan", item.keterangan);
        fd.append("surveyed_at", item.surveyed_at);
        if (item.foto_meter) fd.append("foto_meter", item.foto_meter, "foto_meter.jpg");
        if (item.foto_rumah) fd.append("foto_rumah", item.foto_rumah, "foto_rumah.jpg");
        if (item.foto_tambahan) fd.append("foto_tambahan", item.foto_tambahan, "foto_tambahan.jpg");

        await request({
          method: "POST",
          url: API_ENDPOINTS.SURVEI.LIST,
          data: fd,
          headers: { "Content-Type": "multipart/form-data" },
        });
        await removePendingSurvey(item.client_uid);
      }
      toast.success("Semua antrean offline berhasil dikirim.");
      await loadPending();
      fetchServerHistory();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Offline Queue */}
      {pendingList.length > 0 && (
        <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Antrean Offline ({pendingList.length})
              </h3>
              <p className="text-xs text-amber-700">Menunggu koneksi internet untuk dikirim</p>
            </div>
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={!isOnline || syncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              {syncing ? "Mengirim..." : "Kirim Semua"}
            </button>
          </div>

          <div className="space-y-2">
            {pendingList.map((item) => (
              <div
                key={item.client_uid}
                className="bg-white rounded-xl p-3 border border-amber-200 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{item.nama}</p>
                  <p className="text-[11px] font-mono text-slate-500">IDPEL: {item.idpel}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removePendingSurvey(item.client_uid);
                    loadPending();
                  }}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                  title="Hapus dari antrean"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Server History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Riwayat Survei Terkirim</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari IDPEL / Nama..."
                className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <AppSelect
              options={TYPE_OPTIONS}
              value={typeFilter}
              onChange={(opt) => setTypeFilter(opt || TYPE_OPTIONS[0])}
              isSearchable={false}
            />
            <AppDatePicker
              selected={startDate}
              onChange={setStartDate}
              placeholder="Mulai Tanggal"
            />
          </div>
        </div>

        {!isOnline ? (
          <EmptyState
            title="Anda sedang offline"
            description="Riwayat survei yang sudah terkirim ke server akan tampil saat koneksi kembali online."
          />
        ) : loading ? (
          <LoadingSkeleton rows={4} />
        ) : rows.length === 0 ? (
          <EmptyState title="Belum ada riwayat" description="Belum ada data survei yang dikirim." />
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((item) => (
              <div key={item.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{item.nama}</span>
                      <StatusBadge variant={item.is_new_customer ? "warning" : "success"}>
                        {item.is_new_customer ? "Pelanggan Baru" : "Database"}
                      </StatusBadge>
                    </div>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">IDPEL: {item.idpel}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.alamat}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    {formatDateTime(item.surveyed_at)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <a
                    href={`https://maps.google.com/?q=${item.latitude},${item.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}
                  </a>
                  <div className="flex items-center gap-1.5">
                    {[item.foto_meter, item.foto_rumah, item.foto_tambahan]
                      .filter(Boolean)
                      .map((file, idx) => (
                        <button
                          key={file}
                          type="button"
                          onClick={() =>
                            setLightbox({ url: getUploadUrl(file), title: `Foto ${idx + 1} — ${item.nama}` })
                          }
                          className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200"
                        >
                          <img src={getUploadUrl(file)} alt="Foto" className="w-full h-full object-cover" />
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {isOnline && (
          <Pagination
            page={pagination.page}
            limit={pagination.limit}
            total={pagination.total}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        )}
      </div>

      <ImageLightbox
        imageUrl={lightbox.url}
        title={lightbox.title}
        onClose={() => setLightbox({ url: "", title: "" })}
      />
    </div>
  );
};
