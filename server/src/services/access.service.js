import prisma from "../lib/prisma.js";
import ApiError from "../utils/ApiError.js";

const rolePriority = {
  VIEWER: 1,
  COMMENTER: 2,
  EDITOR: 3,
};

const getHigherRole = (currentRole, newRole) => {
  if (!currentRole) return newRole;

  return rolePriority[newRole] > rolePriority[currentRole]
    ? newRole
    : currentRole;
};

const getFolderAncestors = async (folderId) => {
  const ancestors = [];
  const visited = new Set([folderId]);
  let current = await prisma.folder.findUnique({
    where: { id: folderId }, select: { parentId: true, ownerId: true },
  });
  const ownerId = current?.ownerId;
  while (current?.parentId && !visited.has(current.parentId)) {
    visited.add(current.parentId);
    current = await prisma.folder.findFirst({
      where: { id: current.parentId, ownerId },
      select: { id: true, parentId: true, isTrashed: true },
    });
    if (current) ancestors.push(current);
  }

  return ancestors;
};

export const getFileAccessService = async (fileId, userId) => {
  const file = await prisma.file.findUnique({
    where: {
      id: fileId,
    },
    include: {
      shares: {
        where: {
          userId,
        },
      },
    },
  });

  if (!file) {
    throw new ApiError(404, "File not found.");
  }

  if (file.isTrashed) {
    throw new ApiError(404, "File not found.");
  }

  if (file.ownerId === userId) {
    return {
      allowed: true,
      role: "OWNER",
      source: "OWNER",
    };
  }

  let role = null;
  let source = null;

  const directShare = file.shares[0];

  if (directShare) {
    role = directShare.role;
    source = "FILE";
  }

  if (file.folderId) {
    const ancestors = await getFolderAncestors(file.folderId);

    const folderIds = [file.folderId, ...ancestors.map((folder) => folder.id)];

    const folderShares = await prisma.folderShare.findMany({
      where: {
        folderId: {
          in: folderIds,
        },
        userId,
      },
    });

    for (const share of folderShares) {
      const previousRole = role;

      role = getHigherRole(role, share.role);

      if (role !== previousRole) {
        source = "FOLDER";
      }
    }
  }

  if (role) {
    return {
      allowed: true,
      role,
      source,
    };
  }

  throw new ApiError(403, "You do not have permission to access this file.");
};

export const getFolderAccessService = async (folderId, userId) => {
  const folder = await prisma.folder.findUnique({
    where: {
      id: folderId,
    },
    include: {
      shares: {
        where: {
          userId,
        },
      },
    },
  });

  if (!folder) {
    throw new ApiError(404, "Folder not found.");
  }

  if (folder.isTrashed) {
    throw new ApiError(404, "Folder not found.");
  }

  if (folder.ownerId === userId) {
    return {
      allowed: true,
      role: "OWNER",
      source: "OWNER",
    };
  }

  let role = null;
  let source = null;

  const directShare = folder.shares[0];

  if (directShare) {
    role = directShare.role;
    source = "FOLDER";
  }

  const ancestors = await getFolderAncestors(folderId);

  const ancestorIds = ancestors.map((ancestor) => ancestor.id);

  if (ancestorIds.length > 0) {
    const ancestorShares = await prisma.folderShare.findMany({
      where: {
        folderId: {
          in: ancestorIds,
        },
        userId,
      },
    });

    for (const share of ancestorShares) {
      const previousRole = role;

      role = getHigherRole(role, share.role);

      if (role !== previousRole) {
        source = "INHERITED_FOLDER";
      }
    }
  }

  if (role) {
    return {
      allowed: true,
      role,
      source,
    };
  }

  throw new ApiError(403, "You do not have permission to access this folder.");
};

export const getPublicFileAccessService = async (shareToken) => {
  const file = await prisma.file.findUnique({
    where: {
      shareToken,
    },
  });

  if (!file || file.isTrashed || file.linkAccess !== "ANYONE") {
    throw new ApiError(404, "Shared file not found.");
  }

  return {
    allowed: true,
    role: "VIEWER",
    source: "PUBLIC_LINK",
    file,
  };
};

export const getPublicFolderAccessService = async (shareToken) => {
  const folder = await prisma.folder.findUnique({
    where: {
      shareToken,
    },
  });

  if (!folder || folder.isTrashed || folder.linkAccess !== "ANYONE") {
    throw new ApiError(404, "Shared folder not found.");
  }

  return {
    allowed: true,
    role: "VIEWER",
    source: "PUBLIC_LINK",
    folder,
  };
};

const resolvePublicFolder = async (shareToken, folderId) => {
  if (folderId !== undefined && (
    typeof folderId !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(folderId)
  )) {
    throw new ApiError(404, "Shared folder not found.");
  }
  const { folder: root } = await getPublicFolderAccessService(shareToken);
  const breadcrumb = [];
  const seen = new Set();
  let currentId = folderId || root.id;

  while (currentId !== root.id && !seen.has(currentId)) {
    seen.add(currentId);
    const folder = await prisma.folder.findFirst({
      where: { id: currentId, ownerId: root.ownerId, isTrashed: false },
      select: { id: true, name: true, parentId: true },
    });
    if (!folder?.parentId) throw new ApiError(404, "Shared folder not found.");
    breadcrumb.unshift({ id: folder.id, name: folder.name });
    currentId = folder.parentId;
  }
  if (currentId !== root.id) throw new ApiError(404, "Shared folder not found.");
  breadcrumb.unshift({ id: root.id, name: root.name });
  return { folder: breadcrumb.at(-1), breadcrumb, ownerId: root.ownerId };
};

export const getPublicFolderContents = async (shareToken, folderId) => {
  const { folder, breadcrumb, ownerId } = await resolvePublicFolder(shareToken, folderId);
  const [folders, files] = await Promise.all([
    prisma.folder.findMany({
      where: { parentId: folder.id, ownerId, isTrashed: false },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.file.findMany({
      where: { folderId: folder.id, ownerId, isTrashed: false },
      orderBy: { name: "asc" },
    }),
  ]);
  return { folder, folders, files, breadcrumb };
};

export const getPublicFolderFile = async (shareToken, folderId, fileId) => {
  const { folder, ownerId } = await resolvePublicFolder(shareToken, folderId);
  const file = await prisma.file.findFirst({
    where: { id: fileId, folderId: folder.id, ownerId, isTrashed: false },
  });
  if (!file) throw new ApiError(404, "Shared file not found.");
  return file;
};
