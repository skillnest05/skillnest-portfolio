import { NextRequest, NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  authorizeMediaRequest,
  checkRateLimit,
  enforceSameOriginIfBrowser,
  ensureBlobConfigured,
  isValidBlobTarget,
} from "@/lib/media-server";

const MAX_HANDSHAKE_BYTES = 64 * 1024;

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_HANDSHAKE_BYTES) {
    return NextResponse.json(
      { error: "Handshake payload too large." },
      { status: 413 }
    );
  }

  const blobError = ensureBlobConfigured();
  if (blobError) return blobError;

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body || typeof body !== "object" || !("type" in body)) {
    return NextResponse.json(
      { error: "Invalid Vercel Blob client-upload payload." },
      { status: 400 }
    );
  }

  if (body.type === "blob.generate-client-token") {
    const originError = enforceSameOriginIfBrowser(request);
    if (originError) return originError;

    const rateError = checkRateLimit(
      "media-client-token",
      request,
      40,
      15 * 60_000
    );
    if (rateError) return rateError;

    const authError = authorizeMediaRequest(request);
    if (authError) return authError;
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!pathname.startsWith("media/") || !isValidBlobTarget(pathname)) {
          throw new Error('Pathname must stay within valid "media/" namespace.');
        }

        return {
          maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB per direct upload (HD screen recordings)
          addRandomSuffix: true,
          cacheControlMaxAge: 31536000,
          tokenPayload: clientPayload || undefined,
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.info("[media] Client upload completed:", blob.pathname);
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Client upload handshake failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
