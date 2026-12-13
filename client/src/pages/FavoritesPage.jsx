import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useFolderStore from "../store/useFolderStore";
import useFileStore from "../store/useFileStore";
import FolderCard from "../components/FolderCard";
import FileCard from "../components/FileCard";
import DeleteFolderModal from "../components/DeleteFolderModal";
import RenameFolderModal from "../components/RenameFolderModal";
import PreviewFileModal from "../components/PreviewFileModal";
import DeleteFileModal from "../components/DeleteFileModal";
import FileDetailsPanel from "../components/FileDetailsPanel";
import ShareModal from "../components/ShareModal";
import { formatFileSize } from "../utils/formatFileSize";
import { downloadFile } from "../utils/downloadFile";
import { getFiles } from "../services/file.service";
import { getFolders } from "../services/folder.service";

import useAuthStore from "../store/useAuthStore";

const FavoritesPage = () => {
  const userId = useAuthStore((state) => state.user?.id);
  const navigate = useNavigate();

  const {
    folders,
    setFolders,
    toggleFolderFavorite,
    renameFolder,
    moveToTrash,
  } = useFolderStore();

  const {
    files,
    setFiles,
    toggleFileFavorite,
    previewFile,
    setPreviewFile,
    closePreview,
    setDetailFile,
    detailFile,
    closeDetail,
    moveFileToTrash,
  } = useFileStore();

  const [folderToDelete, setFolderToDelete] = useState(null);
  const [folderToEdit, setFolderToEdit] = useState(null);
  const [fileToDelete, setFileToDelete] = useState(null);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [itemToShare, setItemToShare] = useState(null);

  useEffect(() => {
    const fetchFavoritesData = async () => {
      try {
        const [filesResponse, foldersResponse] = await Promise.all([
          getFiles(),
          getFolders(),
        ]);

        setFiles(filesResponse.files);
        setFolders(foldersResponse.folders);
      } catch (error) {
        console.error("Failed to fetch favorites:", error);
      } finally {
        setLoadingFiles(false);
      }
    };

    fetchFavoritesData();
  }, [setFiles, setFolders]);

  const activeFolders = folders.filter((folder) => folder.ownerId === userId && !folder.isTrashed);
  const favoriteFolders = activeFolders.filter((folder) => folder.isFavorite);

  const activeFiles = files.filter((file) => file.ownerId === userId && !file.isTrashed);
  const favoriteFiles = activeFiles.filter((file) => file.isFavorite);

  const hasFavorites = favoriteFolders.length > 0 || favoriteFiles.length > 0;

  if (loadingFiles) {
    return (
      <div className="mt-20 text-center text-slate-500">
        Loading favorites...
      </div>
    );
  }

  if (!hasFavorites) {
    return (
      <div className="mt-20 text-center">
        <h2 className="text-2xl font-semibold text-slate-700">
          No favorites yet
        </h2>

        <p className="mt-3 text-slate-500">
          Star files and folders to access them quickly.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-8 text-4xl font-bold text-slate-900">Favorites</h1>

      {favoriteFolders.length > 0 && (
        <div>
          <h2 className="mb-5 text-2xl font-bold text-slate-900">Folders</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {favoriteFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                name={folder.name}
                isFavorite={folder.isFavorite}
                onClick={() => navigate(`/folder/${folder.id}`)}
                onFavorite={() => toggleFolderFavorite(folder.id)}
                onEdit={() => {
                  setFolderToEdit(folder);
                }}
                onDelete={() => {
                  setFolderToDelete(folder);
                }}
                onShare={() =>
                  setItemToShare({
                    item: folder,
                    type: "folder",
                  })
                }
              />
            ))}
          </div>
        </div>
      )}

      {favoriteFiles.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-5 text-2xl font-bold text-slate-900">Files</h2>

          <div className="space-y-4">
            {favoriteFiles.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                name={file.name}
                size={formatFileSize(file.size)}
                isFavorite={file.isFavorite}
                onClick={() => setPreviewFile(file)}
                onFavorite={() => toggleFileFavorite(file.id)}
                onDetail={() => setDetailFile(file)}
                onDelete={() => setFileToDelete(file)}
                onDownload={() => downloadFile(file)}
                onShare={() =>
                  setItemToShare({
                    item: file,
                    type: "file",
                  })
                }
              />
            ))}
          </div>
        </div>
      )}

      <PreviewFileModal file={previewFile} onClose={closePreview} />

      <FileDetailsPanel file={detailFile} onClose={closeDetail} />

      <ShareModal
        item={itemToShare?.item}
        type={itemToShare?.type}
        onClose={() => setItemToShare(null)}
      />

      <DeleteFolderModal
        folder={folderToDelete}
        onClose={() => setFolderToDelete(null)}
        onConfirm={() => {
          if (!folderToDelete) return;

          moveToTrash(folderToDelete.id);
          setFolderToDelete(null);
        }}
      />

      <RenameFolderModal
        folder={folderToEdit}
        onClose={() => setFolderToEdit(null)}
        onConfirm={(newName) => {
          if (!folderToEdit) return;

          renameFolder(folderToEdit.id, newName);
          setFolderToEdit(null);
        }}
      />

      <DeleteFileModal
        file={fileToDelete}
        onClose={() => setFileToDelete(null)}
        onConfirm={() => {
          if (!fileToDelete) return;

          moveFileToTrash(fileToDelete.id);
          setFileToDelete(null);
        }}
      />
    </div>
  );
};

export default FavoritesPage;
