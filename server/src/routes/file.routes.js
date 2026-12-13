import { Router } from "express";

import protect from "../middleware/auth.middleware.js";
import upload from "../middleware/upload.middleware.js";

import {
  uploadFile,
  getFiles,
  getTrashedFiles,
  moveFileToTrash,
  restoreFile,
  permanentlyDeleteFile,
  toggleFileFavorite,
  downloadFile,
  previewFile,
  getVideoThumbnail,
  getAnalysisOptions,
  analyzeFile,
} from "../controllers/file.controller.js";

const router = Router();

router.post("/upload", protect, upload.single("file"), uploadFile);
router.get("/", protect, getFiles);
router.get("/trash", protect, getTrashedFiles);
router.get("/analysis-options", protect, getAnalysisOptions);
router.post("/:id/analysis", protect, analyzeFile);
router.get("/:id/download", protect, downloadFile);
router.get("/:id/preview", protect, previewFile);
router.get("/:id/thumbnail", protect, getVideoThumbnail);
router.patch("/:id/favorite", protect, toggleFileFavorite);
router.patch("/:id/trash", protect, moveFileToTrash);
router.patch("/:id/restore", protect, restoreFile);
router.delete("/:id", protect, permanentlyDeleteFile);

export default router;
