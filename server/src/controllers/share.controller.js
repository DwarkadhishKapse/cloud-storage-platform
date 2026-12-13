import { deliverFile } from "../services/file-delivery.service.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  getFileSharingService,
  getFolderSharingService,
  addFileShareService,
  addFolderShareService,
  removeFileShareService,
  removeFolderShareService,
  updateFileShareRoleService,
  updateFolderShareRoleService,
  updateFileGeneralAccessService,
  updateFolderGeneralAccessService,
  getSharedFilesWithMeService,
  getSharedFoldersWithMeService,
} from "../services/share.service.js";

import {
  getFileAccessService,
  getFolderAccessService,
  getPublicFileAccessService,
  getPublicFolderContents,
  getPublicFolderFile,
} from "../services/access.service.js";

export const getFileSharing = asyncHandler(async (req, res) => {
  const result = await getFileSharingService(req.params.id, req.user.id);

  return res.status(200).json(result);
});

export const getFolderSharing = asyncHandler(async (req, res) => {
  const result = await getFolderSharingService(req.params.id, req.user.id);

  return res.status(200).json(result);
});

export const addFileShare = asyncHandler(async (req, res) => {
  const { email, role } = req.body;

  const result = await addFileShareService(
    req.params.id,
    req.user.id,
    email,
    role,
  );

  return res.status(200).json(result);
});

export const addFolderShare = asyncHandler(async (req, res) => {
  const { email, role } = req.body;

  const result = await addFolderShareService(
    req.params.id,
    req.user.id,
    email,
    role,
  );

  return res.status(200).json(result);
});

export const updateFileShareRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  const result = await updateFileShareRoleService(
    req.params.id,
    req.user.id,
    req.params.userId,
    role,
  );

  return res.status(200).json(result);
});

export const updateFolderShareRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  const result = await updateFolderShareRoleService(
    req.params.id,
    req.user.id,
    req.params.userId,
    role,
  );

  return res.status(200).json(result);
});

export const removeFileShare = asyncHandler(async (req, res) => {
  const result = await removeFileShareService(
    req.params.id,
    req.user.id,
    req.params.userId,
  );

  return res.status(200).json(result);
});

export const removeFolderShare = asyncHandler(async (req, res) => {
  const result = await removeFolderShareService(
    req.params.id,
    req.user.id,
    req.params.userId,
  );

  return res.status(200).json(result);
});

export const updateFileGeneralAccess = asyncHandler(async (req, res) => {
  const { linkAccess } = req.body;

  const result = await updateFileGeneralAccessService(
    req.params.id,
    req.user.id,
    linkAccess,
  );

  return res.status(200).json(result);
});

export const updateFolderGeneralAccess = asyncHandler(async (req, res) => {
  const { linkAccess } = req.body;

  const result = await updateFolderGeneralAccessService(
    req.params.id,
    req.user.id,
    linkAccess,
  );

  return res.status(200).json(result);
});

export const getSharedFilesWithMe = asyncHandler(async (req, res) => {
  const files = await getSharedFilesWithMeService(req.user.id);

  return res.status(200).json({
    success: true,
    files,
  });
});

export const getSharedFoldersWithMe = asyncHandler(async (req, res) => {
  const folders = await getSharedFoldersWithMeService(req.user.id);

  return res.status(200).json({
    success: true,
    folders,
  });
});

export const getFileAccess = asyncHandler(async (req, res) => {
  const result = await getFileAccessService(req.params.id, req.user.id);

  return res.status(200).json({
    success: true,
    access: result,
  });
});

export const getFolderAccess = asyncHandler(async (req, res) => {
  const result = await getFolderAccessService(req.params.id, req.user.id);

  return res.status(200).json({
    success: true,
    access: result,
  });
});

const sharedFileMetadata = ({ id, name, mimeType, size }) => ({
  id, name, mimeType, size: Number(size),
});

export const getPublicFileAccess = asyncHandler(async (req, res) => {
  const { file } = await getPublicFileAccessService(req.params.shareToken);
  return res.json({ success: true, file: sharedFileMetadata(file) });
});

export const getPublicFolderAccess = asyncHandler(async (req, res) => {
  const { folder, folders, files, breadcrumb } = await getPublicFolderContents(
    req.params.shareToken, req.query.folder,
  );
  return res.json({ success: true, folder, folders, files: files.map(sharedFileMetadata), breadcrumb });
});

export const downloadPublicFile = asyncHandler(async (req, res) => {
  const { file } = await getPublicFileAccessService(req.params.shareToken);
  await deliverFile(req, res, file);
});

export const downloadPublicFolderFile = asyncHandler(async (req, res) => {
  const file = await getPublicFolderFile(req.params.shareToken, req.params.folderId, req.params.fileId);
  await deliverFile(req, res, file);
});
