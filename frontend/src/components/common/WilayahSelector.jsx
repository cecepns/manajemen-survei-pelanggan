import { useEffect, useState } from "react";
import { AppSelect } from "@/components/common/AppSelect";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { request } from "@/utils/request";

export const WilayahSelector = ({ value = {}, onChange, disabled = false }) => {
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);

  const [loadingProv, setLoadingProv] = useState(false);
  const [loadingReg, setLoadingReg] = useState(false);
  const [loadingDist, setLoadingDist] = useState(false);
  const [loadingVil, setLoadingVil] = useState(false);

  useEffect(() => {
    if (disabled) return;
    setLoadingProv(true);
    request({ url: API_ENDPOINTS.WILAYAH.PROVINCES })
      .then((res) => setProvinces(res.data || []))
      .catch(() => setProvinces([]))
      .finally(() => setLoadingProv(false));
  }, [disabled]);

  useEffect(() => {
    if (disabled || !value.provinsi_kode) {
      setRegencies([]);
      return;
    }
    setLoadingReg(true);
    request({ url: API_ENDPOINTS.WILAYAH.REGENCIES(value.provinsi_kode) })
      .then((res) => setRegencies(res.data || []))
      .catch(() => setRegencies([]))
      .finally(() => setLoadingReg(false));
  }, [value.provinsi_kode, disabled]);

  useEffect(() => {
    if (disabled || !value.kabupaten_kode) {
      setDistricts([]);
      return;
    }
    setLoadingDist(true);
    request({ url: API_ENDPOINTS.WILAYAH.DISTRICTS(value.kabupaten_kode) })
      .then((res) => setDistricts(res.data || []))
      .catch(() => setDistricts([]))
      .finally(() => setLoadingDist(false));
  }, [value.kabupaten_kode, disabled]);

  useEffect(() => {
    if (disabled || !value.kecamatan_kode) {
      setVillages([]);
      return;
    }
    setLoadingVil(true);
    request({ url: API_ENDPOINTS.WILAYAH.VILLAGES(value.kecamatan_kode) })
      .then((res) => setVillages(res.data || []))
      .catch(() => setVillages([]))
      .finally(() => setLoadingVil(false));
  }, [value.kecamatan_kode, disabled]);

  const toOption = (code, name) => (code ? { value: code, label: name || code } : null);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Provinsi</label>
        <AppSelect
          options={provinces}
          value={toOption(value.provinsi_kode, value.provinsi_nama)}
          onChange={(opt) =>
            onChange({
              ...value,
              provinsi_kode: opt?.value || "",
              provinsi_nama: opt?.label || "",
              kabupaten_kode: "",
              kabupaten_nama: "",
              kecamatan_kode: "",
              kecamatan_nama: "",
              desa_kode: "",
              desa_nama: "",
            })
          }
          placeholder={loadingProv ? "Memuat provinsi..." : "Pilih Provinsi..."}
          isClearable
          isDisabled={disabled || loadingProv}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Kabupaten / Kota</label>
        <AppSelect
          options={regencies}
          value={toOption(value.kabupaten_kode, value.kabupaten_nama)}
          onChange={(opt) =>
            onChange({
              ...value,
              kabupaten_kode: opt?.value || "",
              kabupaten_nama: opt?.label || "",
              kecamatan_kode: "",
              kecamatan_nama: "",
              desa_kode: "",
              desa_nama: "",
            })
          }
          placeholder={loadingReg ? "Memuat kab/kota..." : "Pilih Kabupaten/Kota..."}
          isClearable
          isDisabled={disabled || !value.provinsi_kode || loadingReg}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Kecamatan</label>
        <AppSelect
          options={districts}
          value={toOption(value.kecamatan_kode, value.kecamatan_nama)}
          onChange={(opt) =>
            onChange({
              ...value,
              kecamatan_kode: opt?.value || "",
              kecamatan_nama: opt?.label || "",
              desa_kode: "",
              desa_nama: "",
            })
          }
          placeholder={loadingDist ? "Memuat kecamatan..." : "Pilih Kecamatan..."}
          isClearable
          isDisabled={disabled || !value.kabupaten_kode || loadingDist}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Desa / Kelurahan</label>
        <AppSelect
          options={villages}
          value={toOption(value.desa_kode, value.desa_nama)}
          onChange={(opt) =>
            onChange({
              ...value,
              desa_kode: opt?.value || "",
              desa_nama: opt?.label || "",
            })
          }
          placeholder={loadingVil ? "Memuat desa..." : "Pilih Desa/Kelurahan..."}
          isClearable
          isDisabled={disabled || !value.kecamatan_kode || loadingVil}
        />
      </div>
    </div>
  );
};
