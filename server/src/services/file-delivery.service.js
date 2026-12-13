import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import cloudinary from "../config/cloudinary.js";
import ApiError from "../utils/ApiError.js";

const getDeliveryOptions = (file) => {
  const path = new URL(file.url).pathname;
  const match = path.match(/\/(image|video|raw)\/(upload|authenticated)\/(?:s--[^/]+--\/)?(?:v(\d+)\/)?/);
  if (!match) throw new ApiError(502, "Invalid file storage location.");
  const [, resourceType, type, version] = match;
  const format = resourceType === "raw" ? undefined : path.match(/\.([a-z0-9]+)$/i)?.[1];
  return { resource_type: resourceType, type, version, format };
};

const getStoredFileUrl = (file, options) => options.type === "authenticated"
  ? cloudinary.url(file.publicId, { ...options, secure: true, sign_url: true })
  : file.url;

export const readStoredFile = async (file, maxBytes, signal) => {
  const url = getStoredFileUrl(file, getDeliveryOptions(file));
  let response;
  try {
    response = await fetch(url, { signal });
  } catch {
    throw new ApiError(502, "Unable to read the file from storage.");
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new ApiError(502, "Unable to read the file from storage.");
  }
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body.cancel();
    throw new ApiError(413, "This PDF is too large to analyze.");
  }

  const chunks = [];
  let total = 0;
  try {
    for await (const chunk of response.body) {
      total += chunk.byteLength;
      if (total > maxBytes) throw new ApiError(413, "This PDF is too large to analyze.");
      chunks.push(chunk);
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, "Unable to read the file from storage.");
  }
  return Buffer.concat(chunks, total);
};

export const removeStoredFile = async (file) => {
  const { resource_type, type } = getDeliveryOptions(file);
  const response = await cloudinary.uploader.destroy(file.publicId, {
    resource_type, type, invalidate: true,
  });
  if (!["ok", "not found"].includes(response.result)) {
    throw new ApiError(502, "Unable to delete the file from storage. Please try again.");
  }
};

export const fileMetadata = ({ url, publicId, shareToken, size, ...file }) => ({
  ...file, size: Number(size),
});

const previewTypes = new Set([
  "application/pdf", "image/jpeg", "image/png", "image/gif",
  "image/webp", "image/avif", "image/bmp", "video/mp4", "video/webm",
  "video/ogg", "video/quicktime", "video/mpeg", "video/x-msvideo",
]);

export const deliverFile = async (req, res, file, preview = false) => {
  const options = getDeliveryOptions(file);
  const url = getStoredFileUrl(file, options);
  const headers = req.headers.range ? { range: req.headers.range } : undefined;
  const signal = AbortSignal.timeout(90_000);
  let response;
  try {
    response = await fetch(url, { headers, signal, method: req.method === "HEAD" ? "HEAD" : "GET" });
  } catch {
    throw new ApiError(502, "Unable to read the file from storage.");
  }
  if (response.status === 416) {
    const range = response.headers.get("content-range");
    if (range) res.set("Content-Range", range);
    await response.body?.cancel();
    return res.status(416).end();
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new ApiError(502, "Unable to read the file from storage.");
  }

  const upstreamType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const storedType = file.mimeType?.split(";")[0].trim().toLowerCase();
  const storedTypeMatchesResource = (options.resource_type === "image" && storedType?.startsWith("image/"))
    || (options.resource_type === "video" && storedType?.startsWith("video/"))
    || (options.resource_type === "raw" && storedType === "application/pdf");
  const inlineType = preview && previewTypes.has(upstreamType)
    ? upstreamType
    : preview && (!upstreamType || upstreamType === "application/octet-stream")
      && storedTypeMatchesResource && previewTypes.has(storedType) ? storedType : null;
  res.attachment(file.name);
  if (inlineType) {
    res.set("Content-Disposition", "inline");
  }
  res.set("Content-Type", inlineType || "application/octet-stream");
  res.set("X-Content-Type-Options", "nosniff");
  for (const header of ["content-range", "accept-ranges"]) {
    const value = response.headers.get(header);
    if (value) res.set(header, value);
  }
  const length = response.headers.get("content-length");
  if (length && !response.headers.has("content-encoding")) res.set("Content-Length", length);
  res.status(response.status);
  if (!response.body) return res.end();
  await pipeline(Readable.fromWeb(response.body), res);
};

export const deliverVideoThumbnail = async (res, file) => {
  const options = getDeliveryOptions(file);
  if (options.resource_type !== "video") {
    throw new ApiError(415, "A thumbnail is not available for this file.");
  }

  const url = cloudinary.url(file.publicId, {
    ...options,
    format: "jpg",
    secure: true,
    sign_url: options.type === "authenticated",
  });

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  } catch {
    throw new ApiError(502, "Unable to read the video thumbnail from storage.");
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new ApiError(502, "Unable to read the video thumbnail from storage.");
  }

  res.set("Content-Type", "image/jpeg");
  res.set("X-Content-Type-Options", "nosniff");
  const length = response.headers.get("content-length");
  if (length && !response.headers.has("content-encoding")) res.set("Content-Length", length);
  res.status(response.status);
  if (!response.body) return res.end();
  await pipeline(Readable.fromWeb(response.body), res);
};
