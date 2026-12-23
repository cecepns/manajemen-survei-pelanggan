import Compressor from "compressorjs";

export const compressImage = (file, options = {}) =>
  new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }

    new Compressor(file, {
      quality: 0.7,
      maxWidth: 1280,
      maxHeight: 1280,
      mimeType: "image/jpeg",
      convertSize: 300000,
      ...options,
      success(result) {
        const compressedFile =
          result instanceof File
            ? result
            : new File([result], file.name.replace(/\.[^.]+$/, ".jpg"), {
                type: result.type || "image/jpeg",
              });
        resolve(compressedFile);
      },
      error(err) {
        reject(err);
      },
    });
  });

export const formatFileSize = (bytes) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};
