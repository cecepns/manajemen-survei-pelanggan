import { Modal } from "@/components/common/Modal";

export const ImageLightbox = ({ imageUrl, title, onClose }) => {
  return (
    <Modal isOpen={!!imageUrl} onClose={onClose} title={title || "Preview Foto"} size="lg">
      {imageUrl && (
        <div className="flex flex-col items-center">
          <img
            src={imageUrl}
            alt={title || "Foto Survei"}
            className="max-h-[70vh] w-auto rounded-xl object-contain border border-slate-200"
          />
        </div>
      )}
    </Modal>
  );
};
