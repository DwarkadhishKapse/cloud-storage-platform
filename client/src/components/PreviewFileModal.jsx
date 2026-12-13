import { useEffect, useState } from "react";
import { FiX, FiFileText } from "react-icons/fi";
import { apiUrl } from "../services/api";
import useAuthStore from "../store/useAuthStore";
import PdfAnalysisPanel from "./PdfAnalysisPanel";

const PreviewContent = ({ file, previewUrl }) => {
  const [previewError, setPreviewError] = useState(false);
  const isImage = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/bmp"].includes(file.mimeType);
  const isPdf = file.mimeType === "application/pdf";
  const isVideo = file.mimeType?.startsWith("video/");

  if (isImage) {
    return previewError ? (
      <p role="alert" className="text-center text-slate-600">
        This image couldn’t be loaded. Please try again later.
      </p>
    ) : (
      <img
        src={previewUrl}
        alt={file.name}
        onError={() => setPreviewError(true)}
        className="max-h-full max-w-full rounded-2xl object-contain shadow-lg"
      />
    );
  }

  if (isPdf) {
    return (
      <iframe
        src={previewUrl}
        title={file.name}
        className="h-full w-full rounded-2xl border"
      />
    );
  }

  if (isVideo) {
    return previewError ? (
      <p role="alert" className="text-center text-slate-600">
        This video couldn’t be loaded. Please try again later.
      </p>
    ) : (
      <video
        controls
        playsInline
        preload="metadata"
        onError={() => setPreviewError(true)}
        className="max-h-full max-w-full rounded-2xl shadow-lg"
      >
        <source src={previewUrl} type={file.mimeType} />
        Your browser does not support this video format.
      </video>
    );
  }

  return (
    <div className="text-center">
      <FiFileText size={72} className="mx-auto text-slate-400" />
      <h3 className="mt-6 text-2xl font-semibold text-slate-800">{file.name}</h3>
      <p className="mt-3 text-slate-500">No preview available for this file type.</p>
      <p className="mt-1 text-sm text-slate-400">Click Download to open it locally.</p>
    </div>
  );
};

const PreviewFileModal = ({ file, onClose }) => {
  useEffect(() => {
    if (!file) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [file, onClose]);

  if (!file) return null;

  return <PreviewDialog key={file.id} file={file} onClose={onClose} />;
};

const PreviewDialog = ({ file, onClose }) => {
  const userId = useAuthStore((state) => state.user?.id);
  const [analyzing, setAnalyzing] = useState(null);
  const previewUrl = apiUrl(`/files/${file.id}/preview`);
  const canAnalyze = (file.mimeType === "application/pdf" || /\.pdf$/i.test(file.name))
    && file.ownerId === userId && !file.isTrashed;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
      <div role="dialog" aria-labelledby="preview-file-title" aria-modal="true"
        className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-6">
          <h2 id="preview-file-title" className="min-w-0 flex-1 truncate text-lg font-semibold text-slate-900">
            {file.name}
          </h2>

          {canAnalyze && (
            <button type="button" aria-pressed={Boolean(analyzing)} onClick={() => setAnalyzing((open) => !open)}
              className="shrink-0 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100">
              {analyzing ? "Back to preview" : "PDF analyzer"}
            </button>
          )}
          <button
            onClick={onClose}
            aria-label="Close file preview"
            className="rounded-xl p-2 transition-colors hover:bg-slate-100"
          >
            <FiX size={24} />
          </button>
        </div>

        <div className={analyzing ? "hidden" : "flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-50 p-3 sm:p-6"}>
          <PreviewContent file={file} previewUrl={previewUrl} />
        </div>
        {analyzing !== null && (
          <div className={analyzing ? "min-h-0 flex-1 overflow-y-auto bg-slate-50" : "hidden"}>
            <PdfAnalysisPanel file={file} />
          </div>
        )}
      </div>
    </div>
  );
};

export default PreviewFileModal;
