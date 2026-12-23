import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  MapPin,
  RefreshCw,
  UserPlus,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { formatDateTime, formatDaya } from "@/utils/formatters";
import {
  getOfflineSyncMeta,
  getPendingSurveys,
  removePendingSurvey,
  savePelangganOffline,
  savePendingSurvey,
  searchPelangganOffline,
} from "@/utils/offlineDb";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { AppSelect } from "@/components/common/AppSelect";
import { StatusBadge } from "@/components/common/StatusBadge";
import { compressImage, formatFileSize } from "@/utils/imageCompressor";

const TARIF_OPTIONS = [
  { value: "R1", label: "R1" },
  { value: "R1M", label: "R1M" },
  { value: "R2", label: "R2" },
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
];

const INITIAL_NEW_CUSTOMER = {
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

const PhotoSlot = ({ label, required, file, onChange, onClear }) => {
  const [preview, setPreview] = useState("");
  const [compressing, setCompressing] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileSelect = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    setCompressing(true);
    try {
      const compressed = await compressImage(rawFile);
      onChange(compressed);
    } catch {
      toast.error("Gagal memproses gambar, menggunakan file asli.");
      onChange(rawFile);
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/70">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </span>
        {file && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              {formatFileSize(file.size)}
            </span>
            <button
              type="button"
              onClick={onClear}
              className="text-xs text-rose-600 hover:underline inline-flex items-center gap-0.5"
            >
              <X className="w-3.5 h-3.5" /> Hapus
            </button>
          </div>
        )}
      </div>

      {preview ? (
        <img
          src={preview}
          alt={label}
          className="w-full h-36 object-cover rounded-lg border border-slate-200"
        />
      ) : (
        <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-300 rounded-lg bg-white hover:border-primary-500 cursor-pointer transition-colors">
          <Camera className="w-6 h-6 text-slate-400 mb-1" />
          <span className="text-xs font-medium text-slate-600">
            {compressing ? "Mengompres foto..." : "Ambil / Pilih Foto"}
          </span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={compressing}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
};

export const PetugasHomePage = () => {
  const isOnline = useOnlineStatus();

  const [syncMeta, setSyncMeta] = useState(null);
  const [downloadingDb, setDownloadingDb] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState("");
  const [pendingList, setPendingList] = useState([]);
  const [syncingQueue, setSyncingQueue] = useState(false);

  const [selectedOption, setSelectedOption] = useState(null);
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState(INITIAL_NEW_CUSTOMER);

  const [coords, setCoords] = useState({ latitude: null, longitude: null, accuracy: null });
  const [locating, setLocating] = useState(false);
  const [alamatTikor, setAlamatTikor] = useState("");
  const [loadingAlamatTikor, setLoadingAlamatTikor] = useState(false);
  const watchIdRef = useRef(null);
  const gpsTimerRef = useRef(null);
  const [fotoMeter, setFotoMeter] = useState(null);
  const [fotoRumah, setFotoRumah] = useState(null);
  const [fotoTambahan, setFotoTambahan] = useState(null);
  const [keterangan, setKeterangan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refreshLocalState = useCallback(async () => {
    const [meta, pending] = await Promise.all([getOfflineSyncMeta(), getPendingSurveys()]);
    setSyncMeta(meta || null);
    setPendingList(pending || []);
  }, []);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (gpsTimerRef.current) {
      clearTimeout(gpsTimerRef.current);
      gpsTimerRef.current = null;
    }
  }, []);

  const fetchAlamatTikor = useCallback(async (lat, lon) => {
    if (!navigator.onLine) return;
    setLoadingAlamatTikor(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.WILAYAH.REVERSE,
        params: { lat, lon },
      });
      if (res?.data?.alamat_tikor) {
        setAlamatTikor(res.data.alamat_tikor);
      }
    } catch {
      // Silent if reverse geocoding fails
    } finally {
      setLoadingAlamatTikor(false);
    }
  }, []);

  const captureGps = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error("Perangkat tidak mendukung GPS.");
      return;
    }

    stopGpsWatch();
    setLocating(true);
    let bestPos = null;

    const finalizeBestPosition = () => {
      stopGpsWatch();
      setLocating(false);
      if (!bestPos) {
        toast.error("Gagal mendapatkan titik koordinat GPS. Pastikan izin lokasi aktif.");
        return;
      }
      const lat = Number(bestPos.coords.latitude.toFixed(7));
      const lon = Number(bestPos.coords.longitude.toFixed(7));
      setCoords({
        latitude: lat,
        longitude: lon,
        accuracy: Math.round(bestPos.coords.accuracy),
      });
      fetchAlamatTikor(lat, lon);
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
          bestPos = pos;
          setCoords({
            latitude: Number(pos.coords.latitude.toFixed(7)),
            longitude: Number(pos.coords.longitude.toFixed(7)),
            accuracy: Math.round(pos.coords.accuracy),
          });
        }
        // Lock immediately once GPS achieves high precision (<= 25m)
        if (pos.coords.accuracy <= 25) {
          finalizeBestPosition();
        }
      },
      () => {
        if (bestPos) {
          finalizeBestPosition();
        } else {
          stopGpsWatch();
          setLocating(false);
          toast.error("Gagal mendapatkan titik koordinat GPS. Pastikan izin lokasi aktif.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // Wait up to 8 seconds for satellite lock, then use the most accurate fix
    gpsTimerRef.current = setTimeout(() => {
      finalizeBestPosition();
    }, 8000);
  }, [stopGpsWatch, fetchAlamatTikor]);

  useEffect(() => {
    refreshLocalState();
    captureGps();
    return () => stopGpsWatch();
  }, [refreshLocalState, captureGps, stopGpsWatch]);

  const handleDownloadDatabase = async () => {
    if (!isOnline) {
      toast.error("Butuh koneksi internet untuk mengunduh database.");
      return;
    }
    setDownloadingDb(true);
    setDownloadProgress("Memulai...");
    try {
      const allRecords = [];
      let currentPage = 1;
      let totalPages = 1;

      do {
        const res = await request({
          url: API_ENDPOINTS.PELANGGAN.DOWNLOAD,
          params: { page: currentPage, limit: 500 },
        });
        const chunk = res.data || [];
        allRecords.push(...chunk);
        totalPages = res.pagination?.totalPages || 1;
        setDownloadProgress(`${currentPage}/${totalPages}`);
        currentPage += 1;
      } while (currentPage <= totalPages);

      await savePelangganOffline(allRecords);
      await refreshLocalState();
      toast.success(`Berhasil mengunduh ${allRecords.length} data pelanggan untuk mode offline.`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengunduh database."));
    } finally {
      setDownloadingDb(false);
      setDownloadProgress("");
    }
  };

  const buildSurveyFormData = (payload) => {
    const fd = new FormData();
    fd.append("client_uid", payload.client_uid);
    fd.append("is_new_customer", payload.is_new_customer ? "1" : "0");
    if (payload.pelanggan_id) fd.append("pelanggan_id", String(payload.pelanggan_id));
    fd.append("idpel", payload.idpel);
    if (payload.no_meter) fd.append("no_meter", payload.no_meter);
    fd.append("nama", payload.nama);
    if (payload.provinsi_kode) fd.append("provinsi_kode", payload.provinsi_kode);
    if (payload.provinsi_nama) fd.append("provinsi_nama", payload.provinsi_nama);
    if (payload.kabupaten_kode) fd.append("kabupaten_kode", payload.kabupaten_kode);
    if (payload.kabupaten_nama) fd.append("kabupaten_nama", payload.kabupaten_nama);
    if (payload.kecamatan_kode) fd.append("kecamatan_kode", payload.kecamatan_kode);
    if (payload.kecamatan_nama) fd.append("kecamatan_nama", payload.kecamatan_nama);
    if (payload.desa_kode) fd.append("desa_kode", payload.desa_kode);
    if (payload.desa_nama) fd.append("desa_nama", payload.desa_nama);
    fd.append("alamat", payload.alamat);
    if (payload.tarif) fd.append("tarif", payload.tarif);
    if (payload.daya) fd.append("daya", String(payload.daya));
    fd.append("latitude", String(payload.latitude));
    fd.append("longitude", String(payload.longitude));
    if (payload.akurasi_gps) fd.append("akurasi_gps", String(payload.akurasi_gps));
    if (payload.alamat_tikor) fd.append("alamat_tikor", payload.alamat_tikor);
    if (payload.keterangan) fd.append("keterangan", payload.keterangan);
    fd.append("surveyed_at", payload.surveyed_at);
    if (payload.foto_meter) fd.append("foto_meter", payload.foto_meter, "foto_meter.jpg");
    if (payload.foto_rumah) fd.append("foto_rumah", payload.foto_rumah, "foto_rumah.jpg");
    if (payload.foto_tambahan) fd.append("foto_tambahan", payload.foto_tambahan, "foto_tambahan.jpg");
    return fd;
  };

  const handleSyncPending = useCallback(async () => {
    if (!isOnline || syncingQueue) return;
    const queue = await getPendingSurveys();
    if (!queue.length) return;

    setSyncingQueue(true);
    let syncedCount = 0;
    try {
      for (const item of queue) {
        const fd = buildSurveyFormData(item);
        await request({
          method: "POST",
          url: API_ENDPOINTS.SURVEI.LIST,
          data: fd,
          headers: { "Content-Type": "multipart/form-data" },
        });
        await removePendingSurvey(item.client_uid);
        syncedCount += 1;
      }
      if (syncedCount > 0) {
        toast.success(`${syncedCount} survei offline berhasil dikirim ke server!`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Sebagian data gagal disinkronkan."));
    } finally {
      setSyncingQueue(false);
      refreshLocalState();
    }
  }, [isOnline, syncingQueue, refreshLocalState]);

  useEffect(() => {
    if (isOnline && pendingList.length > 0) {
      handleSyncPending();
    }
  }, [isOnline, pendingList.length, handleSyncPending]);

  const loadPelangganOptions = async (inputValue) => {
    if (isOnline) {
      try {
        const res = await request({
          url: API_ENDPOINTS.PELANGGAN.OPTIONS,
          params: { search: inputValue },
        });
        return res.data || [];
      } catch {
        // Fallback to offline IndexedDB if API fails
      }
    }
    const localRows = await searchPelangganOffline(inputValue);
    return localRows.map((p) => ({
      value: p.id,
      label: `${p.idpel} — ${p.nama}${p.no_meter ? ` (Meter: ${p.no_meter})` : ""}`,
      pelanggan: p,
    }));
  };

  const resetForm = () => {
    setSelectedOption(null);
    setIsNewCustomer(false);
    setNewCustomer(INITIAL_NEW_CUSTOMER);
    setAlamatTikor("");
    setFotoMeter(null);
    setFotoRumah(null);
    setFotoTambahan(null);
    setKeterangan("");
    captureGps();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const customerData = isNewCustomer ? newCustomer : selectedOption?.pelanggan;
    if (!customerData) {
      toast.error("Pilih pelanggan dari pencarian atau aktifkan Input Pelanggan Baru.");
      return;
    }
    if (!customerData.idpel?.trim() || !customerData.nama?.trim() || !customerData.alamat?.trim()) {
      toast.error("IDPEL, Nama, dan Alamat pelanggan wajib diisi.");
      return;
    }
    if (coords.latitude == null || coords.longitude == null) {
      toast.error("Titik koordinat GPS belum didapatkan. Tekan Perbarui GPS.");
      return;
    }
    if (!fotoMeter || !fotoRumah) {
      toast.error("Foto Meter dan Foto Rumah wajib diambil.");
      return;
    }

    const payload = {
      client_uid: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      pelanggan_id: isNewCustomer ? null : customerData.id,
      is_new_customer: isNewCustomer,
      idpel: customerData.idpel.trim(),
      no_meter: customerData.no_meter?.trim() || "",
      nama: customerData.nama.trim(),
      provinsi_kode: customerData.provinsi_kode || "",
      provinsi_nama: customerData.provinsi_nama || "",
      kabupaten_kode: customerData.kabupaten_kode || "",
      kabupaten_nama: customerData.kabupaten_nama || "",
      kecamatan_kode: customerData.kecamatan_kode || "",
      kecamatan_nama: customerData.kecamatan_nama || "",
      desa_kode: customerData.desa_kode || "",
      desa_nama: customerData.desa_nama || "",
      alamat: customerData.alamat.trim(),
      tarif: customerData.tarif || "R1",
      daya: Number(customerData.daya) || 900,
      latitude: coords.latitude,
      longitude: coords.longitude,
      akurasi_gps: coords.accuracy,
      alamat_tikor: alamatTikor.trim(),
      keterangan: keterangan.trim(),
      surveyed_at: new Date().toISOString(),
      foto_meter: fotoMeter,
      foto_rumah: fotoRumah,
      foto_tambahan: fotoTambahan,
    };

    setSubmitting(true);
    try {
      if (isOnline) {
        const fd = buildSurveyFormData(payload);
        await request({
          method: "POST",
          url: API_ENDPOINTS.SURVEI.LIST,
          data: fd,
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Hasil survei berhasil dikirim ke server!");
      } else {
        await savePendingSurvey(payload);
        toast.success("Mode Offline: Survei disimpan di perangkat dan akan dikirim saat online.");
      }
      resetForm();
      refreshLocalState();
    } catch (err) {
      // Fallback save offline if network request fails
      await savePendingSurvey(payload);
      toast.success("Koneksi terputus. Survei disimpan di antrean offline perangkat.");
      resetForm();
      refreshLocalState();
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCustomer = selectedOption?.pelanggan;

  return (
    <div className="space-y-4">
      {/* Sync & Download Database Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Database Offline</p>
              <p className="text-[11px] text-slate-500">
                {syncMeta
                  ? `${syncMeta.total} pelanggan · Sync ${formatDateTime(syncMeta.syncedAt)}`
                  : "Belum diunduh ke perangkat"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadDatabase}
            disabled={downloadingDb || !isOnline}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-primary-700 text-white hover:bg-primary-800 rounded-xl disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {downloadingDb ? `Mengunduh (${downloadProgress})` : "Download DB"}
          </button>
        </div>

        {pendingList.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-amber-900">
              {pendingList.length} survei menunggu dikirim (Offline)
            </span>
            <button
              type="button"
              onClick={handleSyncPending}
              disabled={!isOnline || syncingQueue}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              {syncingQueue ? "Mengirim..." : "Kirim"}
            </button>
          </div>
        )}
      </div>

      {/* Customer Search Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">1. Cari Data Pelanggan</h2>
          <button
            type="button"
            onClick={() => {
              setIsNewCustomer((prev) => !prev);
              setSelectedOption(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              isNewCustomer
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            {isNewCustomer ? "Batal Pelanggan Baru" : "Pelanggan Baru"}
          </button>
        </div>

        {!isNewCustomer ? (
          <>
            <AppSelect
              async
              loadOptions={loadPelangganOptions}
              value={selectedOption}
              onChange={setSelectedOption}
              placeholder="Ketik IDPEL, No Meter, atau Nama..."
              isClearable
            />

            {selectedCustomer ? (
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{selectedCustomer.nama}</span>
                  <StatusBadge variant="success">Data Master</StatusBadge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">IDPEL:</span>{" "}
                    <strong className="font-mono text-slate-800">{selectedCustomer.idpel}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">No Meter:</span>{" "}
                    <strong className="font-mono text-slate-800">{selectedCustomer.no_meter || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Tarif:</span>{" "}
                    <strong className="text-slate-800">{selectedCustomer.tarif}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Daya:</span>{" "}
                    <strong className="text-slate-800">{formatDaya(selectedCustomer.daya)}</strong>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  <span className="text-slate-500">Alamat:</span> {selectedCustomer.alamat}
                </p>
                {(selectedCustomer.desa_nama || selectedCustomer.kecamatan_nama) && (
                  <p className="text-[11px] text-slate-500">
                    {[
                      selectedCustomer.desa_nama,
                      selectedCustomer.kecamatan_nama,
                      selectedCustomer.kabupaten_nama,
                      selectedCustomer.provinsi_nama,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Jika IDPEL/No Meter tidak ditemukan di database, klik tombol <strong>Pelanggan Baru</strong>.
              </p>
            )}
          </>
        ) : (
          <div className="space-y-3 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200">
            <p className="text-xs font-semibold text-amber-900">
              Input Data Pelanggan Baru (Tidak mengubah master database)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="IDPEL *"
                value={newCustomer.idpel}
                onChange={(e) => setNewCustomer((p) => ({ ...p, idpel: e.target.value }))}
                className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="No Meter"
                value={newCustomer.no_meter}
                onChange={(e) => setNewCustomer((p) => ({ ...p, no_meter: e.target.value }))}
                className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <input
              type="text"
              placeholder="Nama Pelanggan *"
              value={newCustomer.nama}
              onChange={(e) => setNewCustomer((p) => ({ ...p, nama: e.target.value }))}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Alamat Lengkap (Jalan, No Rumah, RT/RW) *"
              value={newCustomer.alamat}
              onChange={(e) => setNewCustomer((p) => ({ ...p, alamat: e.target.value }))}
              className="w-full p-3 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <AppSelect
                options={TARIF_OPTIONS}
                value={TARIF_OPTIONS.find((o) => o.value === newCustomer.tarif)}
                onChange={(opt) => setNewCustomer((p) => ({ ...p, tarif: opt?.value || "R1" }))}
              />
              <AppSelect
                options={DAYA_OPTIONS}
                value={DAYA_OPTIONS.find((o) => o.value === newCustomer.daya)}
                onChange={(opt) => setNewCustomer((p) => ({ ...p, daya: opt?.value || 900 }))}
              />
            </div>
          </div>
        )}
      </div>

      {/* Survey Input Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900">2. Input Data Survei</h2>

        {/* Auto GPS */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-primary-700" />
              Titik Koordinat Otomatis (Tikor)
            </p>
            {coords.latitude != null ? (
              <p className="text-xs font-mono text-slate-600 mt-0.5 truncate">
                {coords.latitude}, {coords.longitude}{" "}
                {coords.accuracy ? `(±${coords.accuracy}m)` : ""}
              </p>
            ) : (
              <p className="text-xs text-amber-600 mt-0.5">Mencari lokasi GPS...</p>
            )}
          </div>
          <button
            type="button"
            onClick={captureGps}
            disabled={locating}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-100 flex-shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${locating ? "animate-spin" : ""}`} />
            GPS
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Alamat Otomatis dari Tikor (Read-Only)
          </label>
          <textarea
            rows={2}
            value={alamatTikor}
            readOnly
            placeholder={
              loadingAlamatTikor
                ? "Mengambil detail alamat dari koordinat..."
                : isOnline
                ? "Otomatis terisi dari titik koordinat GPS"
                : "Mode offline: alamat otomatis tersedia saat online"
            }
            className="w-full p-2.5 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-600 cursor-not-allowed focus:outline-none"
          />
        </div>

        {/* 3 Photos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <PhotoSlot
            label="Foto 1: Meter"
            required
            file={fotoMeter}
            onChange={setFotoMeter}
            onClear={() => setFotoMeter(null)}
          />
          <PhotoSlot
            label="Foto 2: Rumah"
            required
            file={fotoRumah}
            onChange={setFotoRumah}
            onClear={() => setFotoRumah(null)}
          />
          <PhotoSlot
            label="Foto 3: Tambahan"
            required={false}
            file={fotoTambahan}
            onChange={setFotoTambahan}
            onClear={() => setFotoTambahan(null)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Keterangan Petugas Survei
          </label>
          <textarea
            rows={3}
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Tulis catatan kondisi meter, rumah, atau kendala di lapangan..."
            className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-primary-600"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 inline-flex items-center justify-center gap-2 bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-60"
        >
          <CheckCircle2 className="w-4 h-4" />
          {submitting
            ? "Menyimpan..."
            : isOnline
            ? "Kirim Hasil Survei"
            : "Simpan Survei (Mode Offline)"}
        </button>
      </form>
    </div>
  );
};
