import { NextRequest, NextResponse } from "next/server";
import { BlobNotFoundError, head } from "@vercel/blob";
import {
  checkRateLimit,
  ensureBlobConfigured,
  isValidBlobTarget,
} from "@/lib/media-server";
import { formatMediaAsset } from "@/lib/media-utils";

export async function GET(request: NextRequest) {
  const rateError = checkRateLimit("media-read", request, 120, 60_000);
  if (rateError) return rateError;

  const blobError = ensureBlobConfigured();
  if (blobError) return blobError;

  const { searchParams } = new URL(request.url);
  const target = (
    searchParams.get("url") ||
    searchParams.get("pathname") ||
    ""
  ).trim();

  if (!target) {
    return NextResponse.json(
      { error: 'Provide either "url" or "pathname" query parameter.' },
      { status: 400 }
    );
  }

  if (!isValidBlobTarget(target)) {
    return NextResponse.json(
      {
        error:
          "Invalid media target. Only HTTPS Vercel Blob URLs or media/ pathnames are allowed.",
      },
      { status: 400 }
    );
  }

  try {
    const metadata = await head(target);
    return NextResponse.json({
      ok: true,
      item: formatMediaAsset(metadata),
    });
  } catch (err) {
    if (err instanceof BlobNotFoundError) {
      return NextResponse.json(
        { error: "Media asset not found in Vercel Blob store." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch media metadata." },
      { status: 502 }
    );
  }
}
