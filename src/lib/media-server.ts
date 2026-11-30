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
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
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

export function checkRateLimit(
  bucket: string,
  request: Request,
  limit: number,
  windowMs: number
): NextResponse | null {
  const store = getRateStore();
  const key = `${bucket}:${getClientIp(request)}`;
  const now = Date.now();
  const active = (store.get(key) ?? []).filter((ts) => now - ts < windowMs);

  if (active.length >= limit) {
    store.set(key, active);
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - active[0])) / 1000)
    );
    return NextResponse.json(
      { error: "Too many requests. Please wait before trying again." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      }
    );
  }

  active.push(now);
  if (!store.has(key) && store.size >= MAX_RATE_KEYS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  store.set(key, active);
  return null;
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
