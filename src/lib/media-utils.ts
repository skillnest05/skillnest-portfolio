export type MediaCategory = "image" | "video" | "file";

export interface MediaAsset {
  url: string;
  downloadUrl: string;
  pathname: string;
  filename: string;
  category: MediaCategory;
  projectSlug: string | null;
  contentType: string | null;
  size: number;
  uploadedAt: string;
  cacheControl?: string;
}

const IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "svg",
  "avif",
  "ico",
  "bmp",
]);

const VIDEO_EXTENSIONS = new Set([
  "mp4",
  "webm",
  "mov",
  "m4v",
  "mkv",
  "avi",
  "ogv",
]);

export function normalizeProjectSlug(raw?: string | null): string {
  if (!raw) return "general";
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "general";
}

export function sanitizeFilename(rawName?: string | null): string {
  const base = (rawName || "upload.bin").split(/[\\/]/).pop() || "upload.bin";
  const cleaned = base
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "upload.bin";
}

export function classifyMediaCategory(
  contentType?: string | null,
  pathname?: string | null
): MediaCategory {
  if (pathname) {
    const match = /^media\/(image|video|file)\//i.exec(pathname);
    if (match) {
      return match[1].toLowerCase() as MediaCategory;
    }
  }

  const mime = (contentType || "").toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";

  const ext = (pathname || "").split(".").pop()?.toLowerCase() || "";
  if (IMAGE_EXTENSIONS.has(ext)) return "image";
  if (VIDEO_EXTENSIONS.has(ext)) return "video";

  return "file";
}

export function extractProjectSlug(pathname: string): string | null {
  const match = /^media\/(?:image|video|file)\/([^/]+)\//i.exec(pathname);
  if (!match) return null;
  const slug = match[1].toLowerCase();
  return slug === "general" ? null : slug;
}

export function buildMediaPathname(options: {
  filename: string;
  category?: MediaCategory | "auto" | null;
  contentType?: string | null;
  projectSlug?: string | null;
}): string {
  const safeName = sanitizeFilename(options.filename);
  const category =
    options.category && options.category !== "auto"
      ? options.category
      : classifyMediaCategory(options.contentType, safeName);
  const slug = normalizeProjectSlug(options.projectSlug);
  return `media/${category}/${slug}/${safeName}`;
}

export function formatMediaAsset(blob: {
  url: string;
  downloadUrl: string;
  pathname: string;
  size?: number;
  uploadedAt?: Date | string;
  contentType?: string | null;
  cacheControl?: string;
}): MediaAsset {
  const filename = blob.pathname.split("/").pop() || blob.pathname;
  const uploadedAt =
    blob.uploadedAt instanceof Date
      ? blob.uploadedAt.toISOString()
      : blob.uploadedAt || new Date().toISOString();

  return {
    url: blob.url,
    downloadUrl: blob.downloadUrl,
    pathname: blob.pathname,
    filename,
    category: classifyMediaCategory(blob.contentType, blob.pathname),
    projectSlug: extractProjectSlug(blob.pathname),
    contentType: blob.contentType ?? null,
    size: typeof blob.size === "number" ? blob.size : 0,
    uploadedAt,
    ...(blob.cacheControl ? { cacheControl: blob.cacheControl } : {}),
  };
}
