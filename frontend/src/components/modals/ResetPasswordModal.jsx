import { useState } from "react";
import toast from "react-hot-toast";
import { KeyRound } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { API_ENDPOINTS } from "@/utils/endpoints";
import { getErrorMessage, request } from "@/utils/request";

export const ResetPasswordModal = ({ isOpen, onClose, userTarget }) => {
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password baru minimal 6 karakter.");
      return;
    }

    setSaving(true);
    try {
      const res = await request({
        method: "PUT",
        url: API_ENDPOINTS.USERS.RESET_PASSWORD(userTarget.id),
        data: { new_password: newPassword },
      });
      toast.success(res.message || "Password berhasil direset.");
      setNewPassword("");
      onClose?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reset Password User"
      subtitle={userTarget ? `Akun: ${userTarget.nama} (@${userTarget.username})` : ""}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Password Baru *</label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Masukkan password baru (min 6 karakter)"
              className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-primary-600"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg disabled:opacity-60"
          >
            {saving ? "Mereset..." : "Reset Password"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
