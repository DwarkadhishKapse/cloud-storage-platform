import FileActionsMenu from "./FileActionsMenu";
import FileThumbnail from "./FileThumbnail";

const FileCard = ({
  file,
  name,
  size,
  onClick,
  isFavorite,
  onFavorite,
  onDelete,
  onDownload,
  onDetail,
  onShare,
}) => {
  return (
    <div
      onClick={onClick}
      className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:border-emerald-300 hover:shadow-md"
    >
      <div className="flex min-w-0 items-center gap-4">
        <FileThumbnail file={file} />

        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-800">{name}</h3>
          <p className="text-sm text-slate-500">{size}</p>
        </div>
      </div>

      <FileActionsMenu
        isFavorite={isFavorite}
        onFavorite={onFavorite}
        onDownload={onDownload}
        onDelete={onDelete}
        onDetail={onDetail}
        onShare={onShare}
      />
    </div>
  );
};

export default FileCard;
