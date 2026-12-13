import { useState } from "react";
import { FiFileText, FiFilm, FiImage, FiPlay } from "react-icons/fi";
import { apiUrl } from "../services/api";

const imageTypes = new Set([
  "image/jpeg", "image/png", "image/gif", "image/webp",
  "image/avif", "image/bmp",
]);

const FileThumbnail = ({ file }) => {
  const [hasError, setHasError] = useState(false);
  const mimeType = file?.mimeType?.toLowerCase();
  const isImage = imageTypes.has(mimeType);
  const isVideo = mimeType?.startsWith("video/");
  const thumbnailUrl = file?.id
    ? isVideo
      ? apiUrl(`/files/${file.id}/thumbnail`)
      : apiUrl(`/files/${file.id}/preview`)
    : null;
  const FallbackIcon = isImage ? FiImage : isVideo ? FiFilm : FiFileText;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
      {(!isImage && !isVideo) || hasError ? (
        <FallbackIcon aria-hidden="true" size={28} className="text-emerald-600" />
      ) : (
        <img
          src={thumbnailUrl}
          alt={isImage ? file.name : `${file.name} video thumbnail`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          onError={() => setHasError(true)}
        />
      )}
      {isVideo && !hasError && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 text-white">
          <FiPlay aria-hidden="true" size={22} />
        </span>
      )}
    </div>
  );
};

export default FileThumbnail;
