import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FiDownload, FiFile, FiFolder } from "react-icons/fi";
import { apiUrl } from "../services/api";
import { getPublicFile, getPublicFolder } from "../services/share.service";
import { formatFileSize } from "../utils/formatFileSize";

const PublicSharePage = () => {
  const { type, token } = useParams();
  const [params] = useSearchParams();
  const folderId = params.get("folder");
  const requestKey = [type, token, folderId].join("/");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!["file", "folder"].includes(type)) return;
    const controller = new AbortController();
    const safeToken = encodeURIComponent(token);
    const request = type === "file"
      ? getPublicFile(safeToken, controller.signal)
      : getPublicFolder(safeToken, folderId, controller.signal);
    request.then((data) => {
      if (!controller.signal.aborted) setResult({ requestKey, data });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      const unavailable = [400, 404].includes(error.response?.status);
      setResult({
        requestKey,
        error: unavailable ? "This link is invalid, restricted, or expired." : "Could not load this share. Try refreshing the page.",
      });
    });
    return () => controller.abort();
  }, [type, token, folderId, requestKey]);

  const current = result?.requestKey === requestKey ? result : null;
  const data = current?.data;
  const sharePath = "/shares/public/" + (type === "file" ? "files/" : "folders/") + encodeURIComponent(token);
  const files = data?.file ? [data.file] : data?.files ?? [];
  const error = ["file", "folder"].includes(type) ? current?.error : "This share link is invalid.";
  const folderLink = (id) => "?folder=" + encodeURIComponent(id);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-emerald-700">ClouD</Link>
          <Link to="/login" className="text-sm font-medium text-emerald-700 hover:underline">Sign in</Link>
        </header>
        <main className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="break-words text-2xl font-bold text-slate-900">
            {data?.file?.name || data?.folder?.name || "Shared item"}
          </h1>
          {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
          {!current && !error && <p role="status" className="mt-4 text-slate-600">Loading shared item…</p>}
          {data?.breadcrumb?.length > 1 && (
            <nav aria-label="Shared folder path" className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              {data.breadcrumb.slice(0, -1).map((folder) => (
                <Link key={folder.id} to={folderLink(folder.id)} className="font-medium text-emerald-700 hover:underline">
                  {folder.name} /
                </Link>
              ))}
              <span aria-current="page">{data.folder.name}</span>
            </nav>
          )}
          {data && (
            <ul className="mt-6 divide-y divide-slate-100">
              {data.folders?.map((folder) => (
                <li key={folder.id}>
                  <Link to={folderLink(folder.id)} className="flex items-center gap-3 rounded-lg px-2 py-3 text-slate-800 hover:bg-slate-50">
                    <FiFolder className="shrink-0 text-emerald-700" />
                    <span className="min-w-0 break-words">{folder.name}</span>
                  </Link>
                </li>
              ))}
              {files.map((file) => (
                <li key={file.id} className="flex items-center gap-3 px-2 py-3">
                  <FiFile className="shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium text-slate-800">{file.name}</p>
                    <p className="text-sm text-slate-500">{formatFileSize(file.size)}</p>
                  </div>
                  <a
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-sm text-white hover:bg-emerald-800"
                    href={apiUrl(sharePath + (data.folder ? "/" + data.folder.id + "/files/" + file.id : "") + "/download")}
                    aria-label={"Download " + file.name}
                  >
                    <FiDownload aria-hidden="true" /> Download
                  </a>
                </li>
              ))}
            </ul>
          )}
          {data?.folder && !data.folders.length && !files.length && (
            <p className="text-slate-600">This folder is empty.</p>
          )}
        </main>
      </div>
    </div>
  );
};

export default PublicSharePage;
