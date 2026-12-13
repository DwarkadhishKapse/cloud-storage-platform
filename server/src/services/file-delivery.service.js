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
  "image/webp", "image/avif", "image/bmp",
]);

export const deliverFile = async (req, res, file, preview = false) => {
  const options = getDeliveryOptions(file);
  const url = options.type === "authenticated"
    ? cloudinary.url(file.publicId, { ...options, secure: true, sign_url: true })
    : file.url;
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

  const upstreamType = response.headers.get("content-type")?.split(";")[0];
  const inline = preview && previewTypes.has(upstreamType);
  res.attachment(file.name);
  if (inline) {
    res.set("Content-Disposition", "inline");
  }
  res.set("Content-Type", inline ? upstreamType : "application/octet-stream");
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
