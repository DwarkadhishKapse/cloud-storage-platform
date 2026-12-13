import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import errorHandler from "./middleware/error.middleware.js";
import prisma from "./lib/prisma.js";
import ApiError from "./utils/ApiError.js";
import authRoutes from "./routes/auth.routes.js";
import folderRoutes from "./routes/folder.routes.js";
import fileRoutes from "./routes/file.routes.js";
import shareRoutes from "./routes/share.routes.js";
import searchRoutes from "./routes/search.routes.js";
import storageRoutes from "./routes/storage.routes.js";

const app = express();
app.disable("x-powered-by");

const allowedOrigins = [
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173", "http://localhost:4173"]),
  "https://cloud-storage-platform-rose.vercel.app",
  ...(process.env.FRONTEND_URL || "").split(",").map((url) => url.trim().replace(/\/$/, "")),
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.get("origin");
    if (origin && !allowedOrigins.includes(origin)) {
      return next(new ApiError(403, "Request origin is not allowed."));
    }
  }
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/shares", shareRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/storage", storageRoutes);

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({
      success: true,
      message: "Server and database are ready",
    });
  } catch (error) {
    console.error("Database readiness check failed:", error.message);
    return res.status(503).json({
      success: false,
      message: "Database unavailable",
    });
  }
});

app.use("/api", (req, res, next) => next(new ApiError(404, "API route not found.")));
app.use(errorHandler);

export default app;
