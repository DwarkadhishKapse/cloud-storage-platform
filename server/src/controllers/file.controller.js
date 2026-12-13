import asyncHandler from "../utils/asyncHandler.js";
import { deliverFile, deliverVideoThumbnail } from "../services/file-delivery.service.js";
import { analyzePdf, getPdfAnalysisOptions } from "../services/pdf-analysis.service.js";

import {
  uploadFileService,
  getFilesService,
  getTrashedFilesService,
  moveFileToTrashService,
  restoreFileService,
  permanentlyDeleteFileService,
  toggleFileFavoriteService,
  getFileForDownloadService,
} from "../services/file.service.js";

export const uploadFile = asyncHandler(async (req, res) => {
  const result = await uploadFileService(req.file, req.body, req.user.id);

  return res.status(201).json(result);
});

export const getFiles = asyncHandler(async (req, res) => {
  const result = await getFilesService(req.user.id);

  return res.status(200).json(result);
});

export const getTrashedFiles = asyncHandler(async (req, res) => {
  const result = await getTrashedFilesService(req.user.id);

  return res.status(200).json(result);
});

export const moveFileToTrash = asyncHandler(async (req, res) => {
  const result = await moveFileToTrashService(req.params.id, req.user.id);

  return res.status(200).json(result);
});

export const restoreFile = asyncHandler(async (req, res) => {
  const result = await restoreFileService(req.params.id, req.user.id);

  return res.status(200).json(result);
});

export const permanentlyDeleteFile = asyncHandler(async (req, res) => {
  const result = await permanentlyDeleteFileService(req.params.id, req.user.id);

  return res.status(200).json(result);
});

export const toggleFileFavorite = asyncHandler(async (req, res) => {
  const result = await toggleFileFavoriteService(req.params.id, req.user.id);

  return res.status(200).json(result);
});

export const downloadFile = asyncHandler(async (req, res) => {
  const file = await getFileForDownloadService(req.params.id, req.user.id);

  await deliverFile(req, res, file);
});

export const previewFile = asyncHandler(async (req, res) => {
  const file = await getFileForDownloadService(req.params.id, req.user.id, true);
  await deliverFile(req, res, file, true);
});

export const getVideoThumbnail = asyncHandler(async (req, res) => {
  const file = await getFileForDownloadService(req.params.id, req.user.id, true);
  await deliverVideoThumbnail(res, file);
});

export const getAnalysisOptions = (req, res) => res.json(getPdfAnalysisOptions());

export const analyzeFile = asyncHandler(async (req, res) => {
  const cancellation = new AbortController();
  const onClose = () => cancellation.abort();
  res.once("close", onClose);
  try {
    const file = await getFileForDownloadService(req.params.id, req.user.id);
    const language = req.body?.language ?? "en";
    const analysis = await analyzePdf(file, req.user.id, language, cancellation.signal);
    if (!res.destroyed) res.json({ success: true, language, analysis });
  } finally {
    res.off("close", onClose);
  }
});
