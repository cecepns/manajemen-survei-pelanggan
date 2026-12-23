import toast from "react-hot-toast";
import { AlertTriangle } from "lucide-react";

export const confirmToast = ({
  title = "Konfirmasi Hapus",
  message = "Apakah Anda yakin ingin menghapus data ini?",
  confirmText = "Ya, Hapus",
  cancelText = "Batal",
  onConfirm,
}) => {
  toast.custom(
    (t) => (
      <div
        className={`${
          t.visible ? "animate-enter" : "animate-leave"
        } max-w-sm w-full bg-white shadow-xl rounded-xl pointer-events-auto border border-slate-200 p-4`}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">{message}</p>
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => toast.dismiss(t.id)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={async () => {
                  toast.dismiss(t.id);
                  if (onConfirm) await onConfirm();
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
              >
                {confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    ),
    { duration: 10000, position: "top-center" }
  );
};
