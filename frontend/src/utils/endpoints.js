export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    PROFILE: "/auth/profile",
    CHANGE_PASSWORD: "/auth/change-password",
  },
  USERS: {
    LIST: "/users",
    OPTIONS: "/users/options",
    DETAIL: (id) => `/users/${id}`,
    RESET_PASSWORD: (id) => `/users/${id}/reset-password`,
  },
  PELANGGAN: {
    LIST: "/pelanggan",
    OPTIONS: "/pelanggan/options",
    DOWNLOAD: "/pelanggan/download",
    IMPORT: "/pelanggan/import",
    DELETE_ALL: "/pelanggan/all",
    DETAIL: (id) => `/pelanggan/${id}`,
  },
  SURVEI: {
    LIST: "/survei",
    MAP: "/survei/map",
    STATS: "/survei/stats",
    EXPORT: "/survei/export",
    DETAIL: (id) => `/survei/${id}`,
    VERIFY: (id) => `/survei/${id}/verify`,
  },
  WILAYAH: {
    PROVINCES: "/wilayah/provinces",
    REGENCIES: (provinceCode) => `/wilayah/regencies/${provinceCode}`,
    DISTRICTS: (regencyCode) => `/wilayah/districts/${regencyCode}`,
    VILLAGES: (districtCode) => `/wilayah/villages/${districtCode}`,
    REVERSE: "/wilayah/reverse",
  },
};
