import { useState } from "react";

import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

import CreateFolderModal from "../components/CreateFolderModal";
import UploadFileModal from "../components/UploadFileModal";

const DashboardLayout = () => {
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [folderRefreshKey, setFolderRefreshKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const location = useLocation();

  const folderMatch = location.pathname.match(/^\/folder\/([^/]+)$/);
  const currentFolderId = folderMatch ? folderMatch[1] : null;

  const handleFolderCreated = () => {
    setFolderRefreshKey((prev) => prev + 1);
  };

  const handleFileUpload = () => {
    setFolderRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      {sidebarOpen && (
        <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden" />
      )}
      <Sidebar
        open={sidebarOpen}
        onNavigate={() => setSidebarOpen(false)}
        onNewFolder={() => { setSidebarOpen(false); setIsCreateFolderOpen(true); }}
        onUploadFile={() => { setSidebarOpen(false); setIsUploadModalOpen(true); }}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar onToggleMenu={() => setSidebarOpen((open) => !open)} menuOpen={sidebarOpen} />

        <main className="min-h-0 flex-1 overflow-y-auto bg-white p-4 md:p-6">
          <Outlet
            context={{
              folderRefreshKey,
            }}
          />
        </main>
      </div>

      {isCreateFolderOpen && (
        <CreateFolderModal
          onClose={() => setIsCreateFolderOpen(false)}
          parentId={currentFolderId}
          onFolderCreated={handleFolderCreated}
        />
      )}

      <UploadFileModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        parentId={currentFolderId}
        onUploadSuccess={handleFileUpload}
      />
    </div>
  );
};

export default DashboardLayout;
