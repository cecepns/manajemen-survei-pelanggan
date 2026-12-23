export const formatDateTime = (dateValue) => {
  if (!dateValue) return "-";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDateParam = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const formatDaya = (daya) => {
  if (daya == null || daya === "") return "-";
  return `${Number(daya).toLocaleString("id-ID")} VA`;
};

export const getUploadUrl = (filename) => {
  if (!filename) return "";
  if (filename.startsWith("http") || filename.startsWith("blob:") || filename.startsWith("data:")) {
    return filename;
  }
  const base =
    import.meta.env.VITE_UPLOAD_URL ||
    "https://api.kingcreativestudio.my.id/manajemen-survei-lapangan/uploads";
  return `${base}/${filename}`;
};
