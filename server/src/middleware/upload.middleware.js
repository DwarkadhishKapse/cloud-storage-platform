import multer from "multer";

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    // The parser rejects files at its threshold. Allow exactly 25 MB.
    fileSize: 25 * 1024 * 1024 + 1,
  },
});

export default upload;
