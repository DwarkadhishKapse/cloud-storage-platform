import prisma from "../lib/prisma.js";
import { fileMetadata, removeStoredFile } from "./file-delivery.service.js";
import ApiError from "../utils/ApiError.js";
import cloudinary from "../config/cloudinary.js";
import { getFileAccessService } from "./access.service.js";
import { checkStorageAvailable } from "./storage.service.js";

export const uploadFileService = async (file, body, ownerId) => {
  if (!file) {
    throw new ApiError(400, "No file was uploaded");
  }

  await checkStorageAvailable(ownerId, file.size);

  const folderId = body?.folderId || null;
  const name = typeof body?.fileName === "string" ? body.fileName : file.originalname;
  if (!name || /[\u0000-\u001f\u007f]/.test(name) || Array.from(name).length > 255) {
    throw new ApiError(400, "File names must be 255 characters or fewer.");
  }

  if (folderId) {
    const folder = await prisma.folder.findUnique({
      where: {
        id: folderId,
      },
    });

    if (!folder || folder.isTrashed) {
      throw new ApiError(404, "The specified folder does not exist");
    }

    if (folder.ownerId !== ownerId) {
      throw new ApiError(
        403,
        "You do not have permission to upload files to this folder",
      );
    }
  }

  let uploadResult;

  try {
    uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "cloud-storage-platform",
          resource_type: "auto",
          type: "authenticated",
          filename_override: name,
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }

          resolve(result);
        },
      );

      uploadStream.end(file.buffer);
    });
  } catch (error) {
    throw new ApiError(
      502,
      "Unable to upload the file to storage. Please try again.",
    );
  }

  if (!uploadResult) {
    throw new ApiError(500, "File upload failed");
  }

  let uploadedFile;
  try {
    uploadedFile = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId}::uuid FOR UPDATE`;
      await checkStorageAvailable(ownerId, file.size, tx);
      if (folderId) {
        const folders = await tx.$queryRaw`SELECT "id" FROM "Folder"
          WHERE "id" = ${folderId}::uuid AND "ownerId" = ${ownerId}::uuid AND NOT "isTrashed"
          FOR UPDATE`;
        if (!folders.length) throw new ApiError(404, "The specified folder does not exist");
      }
      return tx.file.create({
        data: {
          name,
          publicId: uploadResult.public_id,
          url: uploadResult.secure_url,
          mimeType: file.mimetype,
          size: BigInt(file.size),
          ownerId,
          folderId,
        },
      });
    });
  } catch (error) {
    try {
      await removeStoredFile({ publicId: uploadResult.public_id, url: uploadResult.secure_url });
    } catch (cleanupError) {
      console.error("Upload cleanup failed:", cleanupError.message);
    }
    throw error;
  }

  return {
    success: true,
    message: "File uploaded successfully",
    file: fileMetadata(uploadedFile),
  };
};

export const getFilesService = async (userId) => {
  const files = await prisma.file.findMany({
    where: {
      isTrashed: false,
      OR: [{ ownerId: userId }, { shares: { some: { userId } } }],
    },
    include: {
      owner: {
        select: {
          id: true,
          username: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
      shares: {
        where: {
          userId,
        },
        select: {
          role: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return {
    success: true,
    files: files.map(fileMetadata),
  };
};

export const moveFileToTrashService = async (fileId, ownerId) => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId}::uuid FOR UPDATE`;
    const file = await tx.file.findUnique({
      where: {
        id: fileId,
      },
    });

    if (!file) {
      throw new ApiError(404, "File not found");
    }

    if (file.ownerId !== ownerId) {
      throw new ApiError(403, "You do not have permission to modify this file");
    }

    if (!file.isTrashed) await tx.file.update({
      where: {
        id: fileId,
      },
      data: {
        isTrashed: true,
        trashBatchId: fileId,
      },
    });

    return {
      success: true,
      message: "File moved to trash successfully",
    };
  });
};

export const toggleFileFavoriteService = async (fileId, ownerId) => {
  const file = await prisma.file.findUnique({
    where: {
      id: fileId,
    },
  });

  if (!file) {
    throw new ApiError(404, "File not found");
  }

  if (file.ownerId !== ownerId) {
    throw new ApiError(403, "You do not have permission to modify this file");
  }

  const updatedFile = await prisma.file.update({
    where: {
      id: fileId,
    },
    data: {
      isFavorite: !file.isFavorite,
    },
  });

  return {
    success: true,
    message: updatedFile.isFavorite
      ? "File added to favorites"
      : "File removed from favorites",
    file: fileMetadata(updatedFile),
  };
};

export const getFileForDownloadService = async (fileId, userId, allowTrashedPreview = false) => {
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
    throw new ApiError(404, "File not found");
  }

  if (file.isTrashed) {
    if (allowTrashedPreview && file.ownerId === userId) return file;
    throw new ApiError(404, "File not found");
  }

  await getFileAccessService(fileId, userId);

  return file;
}

export const getTrashedFilesService = async (ownerId) => {
  const files = await prisma.file.findMany({
    where: {
      ownerId,
      isTrashed: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  return {
    success: true,
    files: files.map(fileMetadata),
  };
};

export const restoreFileService = async (fileId, ownerId) => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId}::uuid FOR UPDATE`;
    const file = await tx.file.findUnique({
      where: {
        id: fileId,
      },
    });

    if (!file) {
      throw new ApiError(404, "File not found");
    }

    if (file.ownerId !== ownerId) {
      throw new ApiError(403, "You do not have permission to restore this file");
    }

    if (!file.isTrashed) {
      throw new ApiError(400, "File is not in trash");
    }

    if (file.folderId && await tx.folder.findFirst({
      where: { id: file.folderId, isTrashed: true },
      select: { id: true },
    })) {
      throw new ApiError(409, "Restore the containing folder first.");
    }

    const restoredFile = await tx.file.update({
      where: {
        id: fileId,
      },
      data: {
        isTrashed: false,
        trashBatchId: null,
      },
    });

    return {
      success: true,
      message: "File restored successfully",
      file: fileMetadata(restoredFile),
    };
  });
};

export const permanentlyDeleteFileService = async (fileId, ownerId) => {
  const file = await prisma.file.findUnique({
    where: {
      id: fileId,
    },
  });

  if (!file) {
    throw new ApiError(404, "File not found");
  }

  if (file.ownerId !== ownerId) {
    throw new ApiError(403, "You do not have permission to delete this file");
  }

  if (!file.isTrashed) {
    throw new ApiError(400, "File is not in trash");
  }

  try {
    await removeStoredFile(file);
  } catch (error) {
    console.error("Storage deletion failed:", error.message);
    throw new ApiError(502, "Unable to delete the file from storage. Please try again.");
  }

  await prisma.file.delete({
    where: {
      id: fileId,
    },
  });

  return {
    success: true,
    message: "File permanently deleted",
  };
};
