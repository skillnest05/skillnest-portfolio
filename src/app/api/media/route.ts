import { NextRequest, NextResponse } from "next/server";
import { del, list, put, BlobAccessError } from "@vercel/blob";
import {
  authorizeMediaRequest,
  checkRateLimit,
  enforceSameOriginIfBrowser,
  ensureBlobConfigured,
  isValidBlobTarget,
} from "@/lib/media-server";
import {
  buildMediaPathname,
  formatMediaAsset,
  normalizeProjectSlug,
  type MediaCategory,
} from "@/lib/media-utils";

const VALID_CATEGORIES = new Set(["all", "image", "video", "file"]);
const MAX_SERVERLESS_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_DELETE_BATCH = 50;

export async function GET(request: NextRequest) {
  const rateError = checkRateLimit("media-read", request, 120, 60_000);
  if (rateError) return rateError;

  const { searchParams } = new URL(request.url);
  const graceful = searchParams.get("graceful") === "1";

  const blobGuard = ensureBlobConfigured();
  if (blobGuard) {
    if (graceful) {
      return NextResponse.json({
        ok: true,
        configured: false,
        count: 0,
        hasMore: false,
        cursor: null,
        items: [],
      });
    }
    return blobGuard;
  }

  try {
    const rawCategory = (searchParams.get("category") || "all").toLowerCase();
    const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "all";
    const rawProject = searchParams.get("projectSlug");
    const projectSlug = rawProject ? normalizeProjectSlug(rawProject) : null;
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const cursor = searchParams.get("cursor") || undefined;

    const rawLimit = Number.parseInt(searchParams.get("limit") || "50", 10);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 100)
      : 50;

    let prefix = "media/";
    if (category !== "all" && projectSlug) {
      prefix = `media/${category}/${projectSlug}/`;
    } else if (category !== "all") {
      prefix = `media/${category}/`;
    }

    const result = await list({
      prefix,
      cursor,
      limit,
    });

    let items = result.blobs.map((b) => formatMediaAsset(b));

    if (category === "all" && projectSlug) {
      items = items.filter((item) => item.projectSlug === projectSlug);
    }

    if (search) {
      items = items.filter(
        (item) =>
          item.filename.toLowerCase().includes(search) ||
          item.pathname.toLowerCase().includes(search) ||
          (item.projectSlug && item.projectSlug.includes(search))
      );
    }

    items.sort(
      (a, b) =>
        new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );

    return NextResponse.json({
      ok: true,
      configured: true,
      count: items.length,
      hasMore: result.hasMore,
      cursor: result.cursor ?? null,
      items,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to list stored media." },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  const originError = enforceSameOriginIfBrowser(request);
  if (originError) return originError;

  const rateError = checkRateLimit("media-write", request, 60, 15 * 60_000);
  if (rateError) return rateError;

  const authError = authorizeMediaRequest(request);
  if (authError) return authError;

  const blobError = ensureBlobConfigured();
  if (blobError) return blobError;

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_SERVERLESS_UPLOAD_BYTES
  ) {
    return NextResponse.json(
      {
        error:
          "File exceeds serverless request body limit (~4.5 MB). Use POST /api/media/client-upload for large HD screen recordings.",
      },
      { status: 413 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const contentTypeHeader = (request.headers.get("content-type") || "").toLowerCase();

    let payload: Blob | Buffer | File;
    let filename = searchParams.get("filename") || request.headers.get("x-filename") || "";
    let resolvedContentType =
      searchParams.get("contentType") ||
      request.headers.get("x-content-type") ||
      (!contentTypeHeader.includes("multipart/form-data") && contentTypeHeader
        ? contentTypeHeader.split(";")[0].trim()
        : "");
    let rawCategory = searchParams.get("category");
    let rawProjectSlug = searchParams.get("projectSlug");
    let addRandomSuffix = searchParams.get("addRandomSuffix") !== "false";

    if (contentTypeHeader.includes("multipart/form-data")) {
      const form = await request.formData();
      const entry = form.get("file");

      if (!entry || !(entry instanceof Blob)) {
        return NextResponse.json(
          { error: 'Missing "file" field in multipart/form-data payload.' },
          { status: 400 }
        );
      }

      if (entry.size === 0) {
        return NextResponse.json(
          { error: "Uploaded file is empty (0 bytes)." },
          { status: 400 }
        );
      }

      payload = entry;
      if (!filename && entry instanceof File && entry.name) {
        filename = entry.name;
      }
      const formFilename = form.get("filename");
      if (typeof formFilename === "string" && formFilename.trim()) {
        filename = formFilename.trim();
      }
      if (!resolvedContentType && entry.type) {
        resolvedContentType = entry.type;
      }
      const formCategory = form.get("category");
      if (typeof formCategory === "string" && formCategory.trim()) {
        rawCategory = formCategory.trim();
      }
      const formSlug = form.get("projectSlug");
      if (typeof formSlug === "string" && formSlug.trim()) {
        rawProjectSlug = formSlug.trim();
      }
      const formSuffix = form.get("addRandomSuffix");
      if (typeof formSuffix === "string" && formSuffix.trim() === "false") {
        addRandomSuffix = false;
      }
    } else {
      const buf = Buffer.from(await request.arrayBuffer());
      if (buf.byteLength === 0) {
        return NextResponse.json(
          {
            error:
              'Empty request body. Send multipart/form-data with a "file" field, or a raw binary body with ?filename=...',
          },
          { status: 400 }
        );
      }
      payload = buf;
    }

    if (!filename) {
      return NextResponse.json(
        {
          error:
            'Missing filename. Provide a File in multipart/form-data or pass ?filename=... / x-filename header.',
        },
        { status: 400 }
      );
    }

    const category =
      rawCategory === "image" || rawCategory === "video" || rawCategory === "file"
        ? (rawCategory as MediaCategory)
        : "auto";

    const pathname = buildMediaPathname({
      filename,
      category,
      contentType: resolvedContentType || null,
      projectSlug: rawProjectSlug,
    });

    const blob = await put(pathname, payload, {
      access: "public",
      contentType: resolvedContentType || undefined,
      addRandomSuffix,
      allowOverwrite: !addRandomSuffix,
      cacheControlMaxAge: 31536000,
    });

    const item = formatMediaAsset({
      ...blob,
      size: payload instanceof Blob ? payload.size : payload.byteLength,
      uploadedAt: new Date(),
    });

    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (err) {
    if (err instanceof BlobAccessError) {
      return NextResponse.json(
        { error: "Vercel Blob access denied. Verify BLOB_READ_WRITE_TOKEN." },
        { status: 403 }
      );
    }
    const message =
      err instanceof Error ? err.message : "Failed to upload media to Vercel Blob.";
    const status = /413|too large|payload/i.test(message) ? 413 : 502;
    return NextResponse.json(
      {
        error:
          status === 413
            ? "File exceeds serverless request body limit (~4.5 MB). Use POST /api/media/client-upload for large HD screen recordings."
            : "Failed to upload media to Vercel Blob.",
      },
      { status }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const originError = enforceSameOriginIfBrowser(request);
  if (originError) return originError;

  const rateError = checkRateLimit("media-write", request, 60, 15 * 60_000);
  if (rateError) return rateError;

  const authError = authorizeMediaRequest(request);
  if (authError) return authError;

  const blobError = ensureBlobConfigured();
  if (blobError) return blobError;

  try {
    const { searchParams } = new URL(request.url);
    const targets: string[] = [];

    const queryUrl = searchParams.get("url") || searchParams.get("pathname");
    if (queryUrl) targets.push(queryUrl);

    const body: unknown = await request.json().catch(() => null);
    if (body && typeof body === "object") {
      const record = body as { url?: unknown; urls?: unknown; pathname?: unknown };
      if (typeof record.url === "string" && record.url.trim()) {
        targets.push(record.url.trim());
      }
      if (typeof record.pathname === "string" && record.pathname.trim()) {
        targets.push(record.pathname.trim());
      }
      if (Array.isArray(record.urls)) {
        for (const item of record.urls) {
          if (typeof item === "string" && item.trim()) {
            targets.push(item.trim());
          }
        }
      }
    }

    const uniqueTargets = Array.from(new Set(targets));
    if (uniqueTargets.length === 0) {
      return NextResponse.json(
        { error: 'Provide "url", "pathname", or "urls" to delete.' },
        { status: 400 }
      );
    }

    if (uniqueTargets.length > MAX_DELETE_BATCH) {
      return NextResponse.json(
        { error: `Maximum ${MAX_DELETE_BATCH} assets can be deleted per request.` },
        { status: 400 }
      );
    }

    const invalidTarget = uniqueTargets.find((t) => !isValidBlobTarget(t));
    if (invalidTarget) {
      return NextResponse.json(
        {
          error:
            "Invalid media target. Only HTTPS Vercel Blob URLs or media/ pathnames are allowed.",
        },
        { status: 400 }
      );
    }

    await del(uniqueTargets);
    return NextResponse.json({ ok: true, deleted: uniqueTargets });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete media asset." },
      { status: 502 }
    );
  }
}
