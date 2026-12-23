import { api } from "@/utils/api";

export const getErrorMessage = (error, fallback = "Terjadi kesalahan pada server.") => {
  if (!navigator.onLine) {
    return "Tidak ada koneksi internet.";
  }
  return error?.response?.data?.message || error?.message || fallback;
};

export const request = async ({ method = "GET", url, data, params, headers, responseType }) => {
  const response = await api.request({
    method,
    url,
    data,
    params,
    headers,
    responseType,
  });
  return response.data;
};
