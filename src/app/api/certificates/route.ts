import { NextRequest, NextResponse } from "next/server";
import { head, list, BlobNotFoundError } from "@vercel/blob";
import { checkRateLimit, ensureBlobConfigured } from "@/lib/media-server";
import { certificates, type Certificate } from "@/lib/data";

const MANIFEST_PATHNAME = "certificates/manifest.json";
const CERTIFICATES_PREFIX = "certificates/";

function isSafeExternalUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function inferFileType(
  rawFileType: unknown,
  contentType: unknown,
  pathnameOrUrl: unknown
): "image" | "pdf" {
  if (rawFileType === "pdf" || rawFileType === "image") {
    return rawFileType;
  }
  if (typeof contentType === "string" && contentType.toLowerCase().includes("pdf")) {
    return "pdf";
  }
  if (typeof pathnameOrUrl === "string" && /\.pdf($|\?)/i.test(pathnameOrUrl)) {
    return "pdf";
  }
  return "image";
}

function normalizeCertificate(
  raw: unknown,
  fallbackMap: Map<string, Certificate>
): Certificate | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id.trim() : "";
  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (!id || !title) return null;

  const fallback = fallbackMap.get(id);
  const fileUrl = isSafeExternalUrl(record.fileUrl) ? record.fileUrl : fallback?.fileUrl;
  const downloadUrl = isSafeExternalUrl(record.downloadUrl)
    ? record.downloadUrl
    : fileUrl;
  const verifyUrl = isSafeExternalUrl(record.verifyUrl)
    ? record.verifyUrl
    : fallback?.verifyUrl;

  const skills = Array.isArray(record.skills)
    ? record.skills.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    : fallback?.skills ?? [];

  const contentType =
    typeof record.contentType === "string" ? record.contentType : fallback?.contentType;
  const pathname =
    typeof record.pathname === "string" ? record.pathname : fallback?.pathname;

  return {
    id,
    title,
    issuer:
      typeof record.issuer === "string" && record.issuer.trim()
        ? record.issuer.trim()
        : fallback?.issuer ?? "Verified Issuer",
    date:
      typeof record.date === "string" && record.date.trim()
        ? record.date.trim()
        : fallback?.date ?? "",
    category:
      typeof record.category === "string" && record.category.trim()
        ? record.category.trim()
        : fallback?.category ?? "Certificates",
    icon:
      (typeof record.icon === "string" && record.icon.trim()
        ? (record.icon as Certificate["icon"])
        : fallback?.icon) ?? "workspace_premium",
    accentColor:
      typeof record.accentColor === "string" && record.accentColor.trim()
        ? record.accentColor
        : fallback?.accentColor ?? "text-primary",
    ...(typeof record.credentialId === "string" && record.credentialId.trim()
      ? { credentialId: record.credentialId.trim() }
      : fallback?.credentialId
      ? { credentialId: fallback.credentialId }
      : {}),
    ...(verifyUrl ? { verifyUrl } : {}),
    skills,
    summary:
      typeof record.summary === "string" && record.summary.trim()
        ? record.summary.trim()
        : fallback?.summary ?? "",
    ...(pathname ? { pathname } : {}),
    ...(fileUrl ? { fileUrl } : {}),
    ...(downloadUrl ? { downloadUrl } : {}),
    ...(contentType ? { contentType } : {}),
    ...(fileUrl
      ? { fileType: inferFileType(record.fileType, contentType, pathname ?? fileUrl) }
      : {}),
    ...(typeof record.size === "number" && Number.isFinite(record.size)
      ? { size: record.size }
      : {}),
  };
}

export async function GET(request: NextRequest) {
  const rateError = checkRateLimit("certificates-read", request, 120, 60_000);
  if (rateError) return rateError;

  const fallbackMap = new Map(certificates.map((cert) => [cert.id, cert]));

  const blobGuard = ensureBlobConfigured();
  if (blobGuard) {
    return NextResponse.json({
      ok: true,
      configured: false,
      source: "fallback",
      count: certificates.length,
      items: certificates,
    });
  }

  try {
    const manifestMeta = await head(MANIFEST_PATHNAME);
    const cacheBustedUrl = `${manifestMeta.url}?v=${encodeURIComponent(manifestMeta.etag)}`;
    const manifestRes = await fetch(cacheBustedUrl, { cache: "no-store" });

    if (manifestRes.ok) {
      const parsed: unknown = await manifestRes.json().catch(() => null);
      if (Array.isArray(parsed)) {
        const items = parsed
          .map((item) => normalizeCertificate(item, fallbackMap))
          .filter((item): item is Certificate => item !== null);

        if (items.length > 0) {
          return NextResponse.json({
            ok: true,
            configured: true,
            source: "blob-manifest",
            count: items.length,
            items,
          });
        }
      }
    }
  } catch (error) {
    if (!(error instanceof BlobNotFoundError)) {
      // Fall through to prefix listing or static metadata if manifest read transiently failed.
    }
  }

  try {
    const listed = await list({ prefix: CERTIFICATES_PREFIX, limit: 100 });
    const fileBlobs = listed.blobs.filter((blob) => blob.pathname !== MANIFEST_PATHNAME);

    const items = certificates.map((cert) => {
      const match = fileBlobs.find((blob) =>
        blob.pathname.startsWith(`${CERTIFICATES_PREFIX}${cert.id}.`)
      );
      if (!match) return cert;
      return {
        ...cert,
        pathname: match.pathname,
        fileUrl: match.url,
        downloadUrl: match.downloadUrl,
        fileType: inferFileType(undefined, undefined, match.pathname),
        size: match.size,
      } satisfies Certificate;
    });

    return NextResponse.json({
      ok: true,
      configured: true,
      source: fileBlobs.length > 0 ? "blob-list" : "fallback",
      count: items.length,
      items,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load certificates from Vercel Blob." },
      { status: 502 }
    );
  }
}
