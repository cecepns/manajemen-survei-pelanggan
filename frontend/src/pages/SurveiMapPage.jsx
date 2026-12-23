import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Map as MapIcon, RefreshCw, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";
import { formatDateParam, formatDateTime, formatDaya, getUploadUrl } from "@/utils/formatters";
import { AppSelect } from "@/components/common/AppSelect";
import { AppDatePicker } from "@/components/common/AppDatePicker";

const TYPE_OPTIONS = [
  { value: "", label: "Semua Sumber Data" },
  { value: "0", label: "Database" },
  { value: "1", label: "Pelanggan Baru" },
];

const createPinIcon = (isNewCustomer) => {
  const color = isNewCustomer ? "#d97706" : "#0f766e";
  const ring = isNewCustomer ? "#fef3c7" : "#ccfbf1";
  return L.divIcon({
    className: "",
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -34],
    html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="${color}"/>
      <circle cx="14" cy="14" r="6" fill="${ring}"/>
    </svg>`,
  });
};

export const SurveiMapPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markersByIdRef = useRef(new Map());

  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [petugasFilter, setPetugasFilter] = useState(null);
  const [typeFilter, setTypeFilter] = useState(TYPE_OPTIONS[0]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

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

  const loadSurveyOptions = async (inputValue) => {
    try {
      const res = await request({
        url: API_ENDPOINTS.SURVEI.MAP,
        params: {
          search: inputValue,
          petugas_id: isAdmin ? petugasFilter?.value || "" : "",
          is_new_customer: typeFilter?.value ?? "",
          start_date: formatDateParam(startDate),
          end_date: formatDateParam(endDate),
        },
      });
      return (res.data || []).slice(0, 30).map((item) => ({
        value: item.id,
        label: `${item.idpel} — ${item.nama}${item.no_meter ? ` (Meter: ${item.no_meter})` : ""}`,
        item,
      }));
    } catch {
      return [];
    }
  };

  const fetchPoints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request({
        url: API_ENDPOINTS.SURVEI.MAP,
        params: {
          petugas_id: isAdmin ? petugasFilter?.value || "" : "",
          is_new_customer: typeFilter?.value ?? "",
          start_date: formatDateParam(startDate),
          end_date: formatDateParam(endDate),
        },
      });
      setPoints(res.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memuat data peta survei."));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, petugasFilter, typeFilter, startDate, endDate]);

  useEffect(() => {
    fetchPoints();
  }, [fetchPoints]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-6.2088, 106.8456],
      zoom: 12,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markersByIdRef.current.clear();
    };
  }, []);

  // Render markers whenever points change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByIdRef.current.clear();
    const validBounds = [];

    points.forEach((item) => {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      validBounds.push([lat, lng]);
      const marker = L.marker([lat, lng], { icon: createPinIcon(Boolean(item.is_new_customer)) });

      const photoHtml = item.foto_meter
        ? `<img src="${getUploadUrl(item.foto_meter)}" alt="Foto Meter" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-top:6px;border:1px solid #e2e8f0;" />`
        : "";

      const popupHtml = `
        <div style="min-width:220px;max-width:260px;font-family:Inter,sans-serif;font-size:12px;line-height:1.4;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
            <strong style="font-size:13px;color:#0f172a;">${item.nama}</strong>
            <span style="font-size:10px;padding:2px 6px;border-radius:999px;font-weight:600;background:${
              item.is_new_customer ? "#fef3c7;color:#92400e" : "#ccfbf1;color:#115e59"
            };">${item.is_new_customer ? "Baru" : "Database"}</span>
          </div>
          <div style="color:#475569;font-family:monospace;font-size:11px;">IDPEL: ${item.idpel}${
            item.no_meter ? ` · Meter: ${item.no_meter}` : ""
          }</div>
          <div style="color:#334155;margin-top:4px;">${item.alamat}</div>
          ${
            item.alamat_tikor
              ? `<div style="color:#0f766e;font-size:11px;margin-top:3px;">Lokasi Tikor: ${item.alamat_tikor}</div>`
              : ""
          }
          <div style="color:#475569;margin-top:4px;">Tarif/Daya: <strong>${item.tarif || "-"}</strong> / ${formatDaya(
            item.daya
          )}</div>
          <div style="color:#64748b;margin-top:2px;">Petugas: ${item.petugas_nama || "-"} · ${formatDateTime(
            item.surveyed_at
          )}</div>
          ${
            item.keterangan
              ? `<div style="margin-top:4px;padding:4px 6px;background:#f8fafc;border-radius:6px;color:#334155;">${item.keterangan}</div>`
              : ""
          }
          ${photoHtml}
          <a href="https://maps.google.com/?q=${lat},${lng}" target="_blank" rel="noreferrer"
             style="display:inline-block;margin-top:6px;color:#0f766e;font-weight:600;text-decoration:none;">
            Buka di Google Maps &rarr;
          </a>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.addTo(layerGroup);
      markersByIdRef.current.set(item.id, marker);
    });

    if (validBounds.length > 0 && !selectedSurvey) {
      map.fitBounds(validBounds, { padding: [40, 40], maxZoom: 16 });
    }
  }, [points, selectedSurvey]);

  // Focus map when user selects a customer from react-select
  const handleSelectCustomer = (option) => {
    setSelectedSurvey(option);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!option?.item) {
      const allLatLngs = points
        .map((p) => [Number(p.latitude), Number(p.longitude)])
        .filter(([lat, lng]) => !Number.isNaN(lat) && !Number.isNaN(lng));
      if (allLatLngs.length > 0) {
        map.fitBounds(allLatLngs, { padding: [40, 40], maxZoom: 16 });
      }
      return;
    }

    const lat = Number(option.item.latitude);
    const lng = Number(option.item.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    map.flyTo([lat, lng], 17, { duration: 0.8 });
    const marker = markersByIdRef.current.get(option.item.id);
    if (marker) {
      setTimeout(() => marker.openPopup(), 350);
    }
  };

  const hasFilters =
    Boolean(selectedSurvey) ||
    Boolean(petugasFilter) ||
    Boolean(typeFilter?.value) ||
    Boolean(startDate) ||
    Boolean(endDate);

  const resetFilters = () => {
    setSelectedSurvey(null);
    setPetugasFilter(null);
    setTypeFilter(TYPE_OPTIONS[0]);
    setStartDate(null);
    setEndDate(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-700 border border-primary-100 flex items-center justify-center flex-shrink-0">
            <MapIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Peta Pemetaan Survei</h2>
            <p className="text-xs text-slate-500">
              Sebaran titik koordinat pelanggan yang sudah disurvei ({points.length} titik)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-3 h-3 rounded-full bg-primary-700 inline-block" /> Database
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" /> Pelanggan Baru
          </span>
          <button
            type="button"
            onClick={fetchPoints}
            disabled={loading}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 bg-slate-50/70 space-y-2.5">
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-2.5`}>
            <AppSelect
              async
              loadOptions={loadSurveyOptions}
              value={selectedSurvey}
              onChange={handleSelectCustomer}
              placeholder="Cari IDPEL / Nama (API)..."
              isClearable
            />

            {isAdmin && (
              <AppSelect
                async
                loadOptions={loadPetugasOptions}
                value={petugasFilter}
                onChange={setPetugasFilter}
                placeholder="Filter Petugas (API)..."
                isClearable
              />
            )}

            <AppSelect
              options={TYPE_OPTIONS}
              value={typeFilter}
              onChange={(opt) => setTypeFilter(opt || TYPE_OPTIONS[0])}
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

          {hasFilters && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-primary-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filter
              </button>
            </div>
          )}
        </div>

        <div className="relative h-[62vh] min-h-[380px] w-full">
          <div ref={mapContainerRef} className="h-full w-full z-10" />
          {loading && (
            <div className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-lg bg-white/95 shadow text-xs font-medium text-slate-700 border border-slate-200">
              Memuat titik survei...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
