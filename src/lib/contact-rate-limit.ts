import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  consumeRateLimit,
  readBodyWithinLimit,
  type RateLimitResult,
} from "@/lib/media-server";

export { readBodyWithinLimit };

export const CONTACT_RATE_COOKIE = "skn_contact_rl_v1";
export const CONTACT_BURST_WINDOW_MS = 60 * 1000;
export const CONTACT_BURST_MAX = 2;
export const CONTACT_RATE_WINDOW_MS = 15 * 60 * 1000;
export const CONTACT_RATE_MAX = 5;
export const CONTACT_EMAIL_MAX = 3;
export const CONTACT_GLOBAL_MAX = 60;

function getContactSigningSecret(): string {
  const envSecret =
    process.env.CONTACT_RATE_LIMIT_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.RESEND_API_KEY ||
    process.env.MEDIA_API_KEY;

  if (envSecret && envSecret.trim().length > 0) {
    return `skillnest-contact-rl:${envSecret.trim()}`;
  }

  const g = globalThis as typeof globalThis & {
    __skillnestContactRlFallbackSecret?: string;
  };
  if (!g.__skillnestContactRlFallbackSecret) {
    g.__skillnestContactRlFallbackSecret = randomBytes(32).toString("hex");
  }
  return g.__skillnestContactRlFallbackSecret;
}

function signPayload(payloadB64: string): string {
  return createHmac("sha256", getContactSigningSecret())
    .update(payloadB64)
    .digest("hex");
}

function formatWaitDuration(seconds: number): string {
  const safeSec = Math.max(1, Math.ceil(seconds));
  if (safeSec < 60) {
    return `${safeSec} second${safeSec === 1 ? "" : "s"}`;
  }
  const mins = Math.ceil(safeSec / 60);
  return `${mins} minute${mins === 1 ? "" : "s"}`;
}

export function buildContactRateLimitResponse(
  retryAfterSec: number,
  headers: Record<string, string>
): NextResponse {
  const safeRetryAfter = Math.max(1, Math.ceil(retryAfterSec));
  return NextResponse.json(
    {
      error: `Too many messages sent recently. Please wait ${formatWaitDuration(safeRetryAfter)} or email directly.`,
      retryAfterSec: safeRetryAfter,
    },
    {
      status: 429,
      headers: {
        ...headers,
        "Retry-After": String(safeRetryAfter),
      },
    }
  );
}

/** Reads and verifies recent Contact submission timestamps from the signed HttpOnly cookie. */
export function readContactCookieTimestamps(
  request: NextRequest,
  now = Date.now()
): number[] {
  const raw = request.cookies.get(CONTACT_RATE_COOKIE)?.value;
  if (!raw || !raw.includes(".")) return [];

  const dotIdx = raw.lastIndexOf(".");
  const payloadB64 = raw.slice(0, dotIdx);
  const sigHex = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sigHex) return [];

  const expectedHex = signPayload(payloadB64);
  if (sigHex.length !== expectedHex.length) return [];

  try {
    const providedBuf = Buffer.from(sigHex, "hex");
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (
      providedBuf.length !== expectedBuf.length ||
      !timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return [];
    }

    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as unknown;
    if (!Array.isArray(decoded)) return [];

    return decoded
      .filter(
        (ts): ts is number =>
          typeof ts === "number" &&
          Number.isFinite(ts) &&
          ts <= now + 5000 &&
          now - ts < CONTACT_RATE_WINDOW_MS
      )
      .sort((a, b) => a - b)
      .slice(-CONTACT_RATE_MAX);
  } catch {
    return [];
  }
}

export function attachContactRateCookie(
  response: NextResponse,
  timestamps: number[],
  rateHeaders?: Record<string, string>
): NextResponse {
  if (response.status === 429 || response.status >= 500) {
    return response;
  }

  if (rateHeaders) {
    for (const [k, v] of Object.entries(rateHeaders)) {
      response.headers.set(k, v);
    }
  }

  const trimmed = timestamps.slice(-CONTACT_RATE_MAX);
  const payloadB64 = Buffer.from(JSON.stringify(trimmed), "utf8").toString(
    "base64url"
  );
  const value = `${payloadB64}.${signPayload(payloadB64)}`;

  response.cookies.set(CONTACT_RATE_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/contact",
    maxAge: Math.ceil(CONTACT_RATE_WINDOW_MS / 1000),
  });
  return response;
}

function checkCookieQuota(
  timestamps: number[],
  now: number,
  windowMs: number,
  maxRequests: number,
  burstWindowMs: number,
  burstMax: number
): RateLimitResult {
  const burst = timestamps.filter((ts) => now - ts < burstWindowMs);
  const windowFull = timestamps.length >= maxRequests;
  const burstFull = burst.length >= burstMax;

  if (windowFull || burstFull) {
    const sustainedRetry = windowFull
      ? Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000))
      : 0;
    const burstRetry = burstFull
      ? Math.max(1, Math.ceil((burstWindowMs - (now - burst[0])) / 1000))
      : 0;
    const retryAfterSec = Math.max(sustainedRetry, burstRetry, 1);
    const resetEpochSec = nowSec(now, retryAfterSec);
    return {
      allowed: false,
      limit: maxRequests,
      remaining: 0,
      retryAfterSec,
      resetEpochSec,
      headers: {
        "Retry-After": String(retryAfterSec),
        "X-RateLimit-Limit": String(maxRequests),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(resetEpochSec),
      },
      response: null,
    };
  }

  const remainingWindow = Math.max(0, maxRequests - (timestamps.length + 1));
  const resetAnchor = timestamps[0] ?? now;
  const resetEpochSec = Math.ceil((resetAnchor + windowMs) / 1000);
  return {
    allowed: true,
    limit: maxRequests,
    remaining: remainingWindow,
    retryAfterSec: 0,
    resetEpochSec,
    headers: {
      "X-RateLimit-Limit": String(maxRequests),
      "X-RateLimit-Remaining": String(remainingWindow),
      "X-RateLimit-Reset": String(resetEpochSec),
    },
    response: null,
  };
}

function nowSec(nowMs: number, retryAfterSec: number): number {
  return Math.ceil(nowMs / 1000) + retryAfterSec;
}

export interface ContactPrecheckState {
  blockedResponse: NextResponse | null;
  nextCookieTimestamps: number[];
  rateHeaders: Record<string, string>;
}

/**
 * Runs pre-parse rate limits (global circuit breaker, IP burst, IP 15m window,
 * and signed browser quota cookie) before JSON parsing or honeypot handling.
 */
export interface ContactRateOptions {
  windowMs?: number;
  maxRequestsPerWindow?: number;
  burstWindowMs?: number;
  burstMax?: number;
  emailMax?: number;
  globalMax?: number;
}

export function runContactPreRateLimits(
  request: NextRequest,
  options: ContactRateOptions = {}
): ContactPrecheckState {
  const windowMs = options.windowMs ?? CONTACT_RATE_WINDOW_MS;
  const maxRequests = options.maxRequestsPerWindow ?? CONTACT_RATE_MAX;
  const burstWindowMs = options.burstWindowMs ?? CONTACT_BURST_WINDOW_MS;
  const burstMax = options.burstMax ?? CONTACT_BURST_MAX;
  const globalMax = options.globalMax ?? CONTACT_GLOBAL_MAX;

  const now = Date.now();
  const existingTimestamps = readContactCookieTimestamps(request, now);

  const globalCheck = consumeRateLimit(
    "contact-global",
    request,
    globalMax,
    windowMs,
    "global"
  );
  if (!globalCheck.allowed) {
    return {
      blockedResponse: buildContactRateLimitResponse(
        globalCheck.retryAfterSec,
        globalCheck.headers
      ),
      nextCookieTimestamps: existingTimestamps,
      rateHeaders: globalCheck.headers,
    };
  }

  const cookieCheck = checkCookieQuota(
    existingTimestamps,
    now,
    windowMs,
    maxRequests,
    burstWindowMs,
    burstMax
  );
  if (!cookieCheck.allowed) {
    return {
      blockedResponse: buildContactRateLimitResponse(
        cookieCheck.retryAfterSec,
        cookieCheck.headers
      ),
      nextCookieTimestamps: existingTimestamps,
      rateHeaders: cookieCheck.headers,
    };
  }

  const burstCheck = consumeRateLimit(
    "contact-burst",
    request,
    burstMax,
    burstWindowMs
  );
  if (!burstCheck.allowed) {
    return {
      blockedResponse: buildContactRateLimitResponse(
        burstCheck.retryAfterSec,
        burstCheck.headers
      ),
      nextCookieTimestamps: existingTimestamps,
      rateHeaders: burstCheck.headers,
    };
  }

  const ipCheck = consumeRateLimit(
    "contact-post",
    request,
    maxRequests,
    windowMs
  );
  if (!ipCheck.allowed) {
    return {
      blockedResponse: buildContactRateLimitResponse(
        ipCheck.retryAfterSec,
        ipCheck.headers
      ),
      nextCookieTimestamps: existingTimestamps,
      rateHeaders: ipCheck.headers,
    };
  }

  const effectiveRemaining = Math.min(ipCheck.remaining, cookieCheck.remaining);
  const rateHeaders: Record<string, string> = {
    "X-RateLimit-Limit": String(maxRequests),
    "X-RateLimit-Remaining": String(effectiveRemaining),
    "X-RateLimit-Reset": String(ipCheck.resetEpochSec),
  };

  return {
    blockedResponse: null,
    nextCookieTimestamps: [...existingTimestamps, now].slice(-maxRequests),
    rateHeaders,
  };
}

/**
 * Enforces an additional per-sender-email sliding window after schema validation
 * so rotating IPs cannot flood a single sender address.
 */
export function checkContactEmailRateLimit(
  request: NextRequest,
  email: string,
  options: ContactRateOptions = {}
): NextResponse | null {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return null;

  const emailCheck = consumeRateLimit(
    "contact-email",
    request,
    options.emailMax ?? CONTACT_EMAIL_MAX,
    options.windowMs ?? CONTACT_RATE_WINDOW_MS,
    normalizedEmail
  );
  if (!emailCheck.allowed) {
    return buildContactRateLimitResponse(
      emailCheck.retryAfterSec,
      emailCheck.headers
    );
  }
  return null;
}
