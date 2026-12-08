import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export function extractBearerOrApiKey(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && /^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, "").trim();
  }
  const apiKeyHeader = request.headers.get("x-api-key");
  return apiKeyHeader ? apiKeyHeader.trim() : null;
}

function safeCompareSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function authorizeMediaRequest(request: Request): NextResponse | null {
  const expectedKey = process.env.MEDIA_API_KEY?.trim();
  if (!expectedKey) {
    return NextResponse.json(
      {
        error:
          "Media upload authentication is not configured. Set MEDIA_API_KEY in .env.local.",
      },
      { status: 503 }
    );
  }

  const providedKey = extractBearerOrApiKey(request);
  if (!providedKey || !safeCompareSecret(providedKey, expectedKey)) {
    return NextResponse.json(
      {
        error:
          "Unauthorized. Provide a valid Bearer token or x-api-key header.",
      },
      { status: 401 }
    );
  }

  return null;
}

export function isValidBlobTarget(target: string): boolean {
  const trimmed = target.trim();
  if (!trimmed || trimmed.length > 512 || /[\r\n\0\\]/.test(trimmed)) {
    return false;
  }

  if (trimmed.startsWith("media/")) {
    return !trimmed.includes("..") && /^media\/[a-zA-Z0-9/._-]+$/.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "blob.vercel-storage.com" ||
        parsed.hostname.endsWith(".blob.vercel-storage.com"))
    );
  } catch {
    return false;
  }
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

const MAX_RATE_KEYS = 2000;

function getRateStore(): Map<string, number[]> {
  const g = globalThis as unknown as {
    __skillnestRateStore?: Map<string, number[]>;
  };
  if (!g.__skillnestRateStore) {
    g.__skillnestRateStore = new Map<string, number[]>();
  }
  return g.__skillnestRateStore;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
  resetEpochSec: number;
  headers: Record<string, string>;
  response: NextResponse | null;
}

const MIN_PRUNE_AGE_MS = 60 * 60 * 1000;

export function consumeRateLimit(
  bucket: string,
  request: Request,
  limit: number,
  windowMs: number,
  subjectKey?: string
): RateLimitResult {
  const store = getRateStore();
  const identifier = subjectKey ?? getClientIp(request);
  const key = `${bucket}:${identifier}`;
  const now = Date.now();
  const active = (store.get(key) ?? []).filter((ts) => now - ts < windowMs);

  if (active.length >= limit) {
    store.delete(key);
    store.set(key, active);
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - active[0])) / 1000)
    );
    const resetEpochSec = Math.ceil((active[0] + windowMs) / 1000);
    const headers: Record<string, string> = {
      "Retry-After": String(retryAfterSec),
      "X-RateLimit-Limit": String(limit),
      "X-RateLimit-Remaining": "0",
      "X-RateLimit-Reset": String(resetEpochSec),
    };
    return {
      allowed: false,
      limit,
      remaining: 0,
      retryAfterSec,
      resetEpochSec,
      headers,
      response: NextResponse.json(
        {
          error: "Too many requests. Please wait before trying again.",
          retryAfterSec,
        },
        {
          status: 429,
          headers,
        }
      ),
    };
  }

  active.push(now);
  if (!store.has(key) && store.size >= MAX_RATE_KEYS) {
    const staleThresholdMs = Math.max(windowMs, MIN_PRUNE_AGE_MS);
    for (const [entryKey, timestamps] of store) {
      const latest = timestamps[timestamps.length - 1] ?? 0;
      if (timestamps.length === 0 || now - latest >= staleThresholdMs) {
        store.delete(entryKey);
      }
    }
    if (store.size >= MAX_RATE_KEYS) {
      const oldestKey = store.keys().next().value;
      if (oldestKey) store.delete(oldestKey);
    }
  }
  store.delete(key);
  store.set(key, active);

  const remaining = Math.max(0, limit - active.length);
  const resetEpochSec = Math.ceil((active[0] + windowMs) / 1000);
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(resetEpochSec),
  };

  return {
    allowed: true,
    limit,
    remaining,
    retryAfterSec: 0,
    resetEpochSec,
    headers,
    response: null,
  };
}

export function checkRateLimit(
  bucket: string,
  request: Request,
  limit: number,
  windowMs: number,
  subjectKey?: string
): NextResponse | null {
  return consumeRateLimit(bucket, request, limit, windowMs, subjectKey).response;
}

export function enforceSameOriginIfBrowser(request: Request): NextResponse | null {
  const origin = request.headers.get("origin")?.trim();
  if (!origin) return null;

  const host = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  ).trim();

  if (!host) {
    return NextResponse.json({ error: "Forbidden origin." }, { status: 403 });
  }

  try {
    const originHost = new URL(origin).host;
    if (originHost.toLowerCase() !== host.toLowerCase()) {
      return NextResponse.json(
        { error: "Cross-origin requests are not allowed." },
        { status: 403 }
      );
    }
    return null;
  } catch {
    return NextResponse.json({ error: "Invalid Origin header." }, { status: 403 });
  }
}

export function ensureBlobConfigured(): NextResponse | null {
  const token =
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
    process.env.VERCEL_BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      {
        error:
          "Vercel Blob store is not configured yet. Add BLOB_READ_WRITE_TOKEN to .env.local (or link a Vercel Blob store in your Vercel project).",
      },
      { status: 503 }
    );
  }
  return null;
}

/** Streams request body up to maxBytes so chunked payloads cannot bypass Content-Length. */
export async function readBodyWithinLimit(
  request: Request,
  maxBytes: number
): Promise<
  { ok: true; text: string } | { ok: false; reason: "too_large" | "read_error" }
> {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { ok: false, reason: "too_large" };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    try {
      const text = await request.text();
      if (Buffer.byteLength(text, "utf8") > maxBytes) {
        return { ok: false, reason: "too_large" };
      }
      return { ok: true, text };
    } catch {
      return { ok: false, reason: "read_error" };
    }
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "read_error" };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return {
    ok: true,
    text: new TextDecoder("utf-8", { fatal: false }).decode(combined),
  };
}
