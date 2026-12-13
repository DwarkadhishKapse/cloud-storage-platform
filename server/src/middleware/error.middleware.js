const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413
    : err.name === "MulterError" ? 400
    : err.code === "P2023" ? 400
    : err.statusCode || err.status || 500;
  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message: err.code === "LIMIT_FILE_SIZE" ? "Files must be 25 MB or smaller."
      : err.code === "P2023" ? "Invalid resource ID."
      : err.type === "entity.parse.failed" ? "Invalid JSON."
      : statusCode === 500 ? "Internal server error."
      : err.message,
  });
};

export default errorHandler;
