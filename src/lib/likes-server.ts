import { createHmac, timingSafeEqual } from "node:crypto";
import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  head,
  put,
} from "@vercel/blob";
import {
  createEmptyLikesStats,
  isValidReactionTag,
  REACTION_TAGS,
  type PortfolioLikesStats,
  type ReactionTag,
} from "@/lib/likes-types";

// Stored intentionally outside "media/" so /api/media and /media never list this counter file
const LIKES_BLOB_PATHNAME = "system/portfolio-likes.json";
export const LIKE_COOKIE_NAME = "skn_like_state_v1";
const MAX_CAS_ATTEMPTS = 4;
const IP_DEDUP_WINDOW_MS = 60 * 60_000;
const MAX_IP_DEDUP_ENTRIES = 2000;

export interface LikeCookiePayload {
  liked: boolean;
  tag?: ReactionTag;
  ts: number;
}

interface LikesMemCache {
  etag: string | null;
  stats: PortfolioLikesStats;
}

function getLikesMemCache(): LikesMemCache | null {
  const g = globalThis as unknown as { __skillnestLikesCache?: LikesMemCache };
  return g.__skillnestLikesCache ?? null;
}

function setLikesMemCache(etag: string | null, stats: PortfolioLikesStats): void {
  const g = globalThis as unknown as { __skillnestLikesCache?: LikesMemCache };
  g.__skillnestLikesCache = { etag, stats };
}

function getLikedIpStore(): Map<string, number> {
  const g = globalThis as unknown as {
    __skillnestLikedIps?: Map<string, number>;
  };
  if (!g.__skillnestLikedIps) {
    g.__skillnestLikedIps = new Map<string, number>();
  }
  return g.__skillnestLikedIps;
}

function getSigningKey(): Buffer | null {
  const seed =
    process.env.MEDIA_API_KEY?.trim() ||
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    "";
  if (!seed) return null;
  return createHmac("sha256", "skillnest-like-cookie-key-v1")
    .update(seed)
    .digest();
}

function hashIpForDedup(ip: string): string | null {
  if (!ip || ip === "unknown") return null;
  const key = getSigningKey();
  if (!key) return null;
  return createHmac("sha256", key).update(ip).digest("base64url");
}

export function hasIpRecentlyLiked(ip: string): boolean {
  const hashed = hashIpForDedup(ip);
  if (!hashed) return false;
  const store = getLikedIpStore();
  const ts = store.get(hashed);
  if (!ts) return false;
  if (Date.now() - ts >= IP_DEDUP_WINDOW_MS) {
    store.delete(hashed);
    return false;
  }
  return true;
}

export function markIpRecentlyLiked(ip: string): void {
  const hashed = hashIpForDedup(ip);
  if (!hashed) return;
  const store = getLikedIpStore();
  if (!store.has(hashed) && store.size >= MAX_IP_DEDUP_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  store.set(hashed, Date.now());
}

export function signLikeCookie(payload: LikeCookiePayload): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyLikeCookie(
  rawValue?: string | null
): LikeCookiePayload | null {
  if (!rawValue || typeof rawValue !== "string") return null;
  const dotIdx = rawValue.indexOf(".");
  if (dotIdx <= 0 || dotIdx >= rawValue.length - 1) return null;

  const key = getSigningKey();
  if (!key) return null;

  const body = rawValue.slice(0, dotIdx);
  const sig = rawValue.slice(dotIdx + 1);
  const expectedSig = createHmac("sha256", key)
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")
    ) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (obj.liked !== true || typeof obj.ts !== "number") return null;
    const tag = isValidReactionTag(obj.tag) ? obj.tag : undefined;
    return { liked: true, tag, ts: obj.ts };
  } catch {
    return null;
  }
}

function normalizeStats(raw: unknown): PortfolioLikesStats {
  const empty = createEmptyLikesStats();
  if (!raw || typeof raw !== "object") return empty;
  const obj = raw as Record<string, unknown>;

  const totalLikes =
    typeof obj.totalLikes === "number" &&
    Number.isFinite(obj.totalLikes) &&
    obj.totalLikes >= 0
      ? Math.floor(obj.totalLikes)
      : 0;

  const rawReactions =
    obj.reactions && typeof obj.reactions === "object"
      ? (obj.reactions as Record<string, unknown>)
      : {};
  for (const tag of REACTION_TAGS) {
    const v = rawReactions[tag];
    empty.reactions[tag] =
      typeof v === "number" && Number.isFinite(v) && v >= 0
        ? Math.floor(v)
        : 0;
  }

  empty.lastLikedAt =
    typeof obj.lastLikedAt === "string" &&
    Number.isFinite(Date.parse(obj.lastLikedAt))
      ? obj.lastLikedAt
      : null;
  empty.totalLikes = totalLikes;
  return empty;
}

export async function readPortfolioLikes(): Promise<{
  stats: PortfolioLikesStats;
  etag: string | null;
}> {
  let meta;
  try {
    meta = await head(LIKES_BLOB_PATHNAME);
  } catch (err) {
    if (err instanceof BlobNotFoundError) {
      return { stats: createEmptyLikesStats(), etag: null };
    }
    throw err;
  }

  const cached = getLikesMemCache();
  if (cached && cached.etag && cached.etag === meta.etag) {
    return { stats: cached.stats, etag: meta.etag };
  }

  const res = await fetch(`${meta.url}?v=${encodeURIComponent(meta.etag)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    if (cached) return { stats: cached.stats, etag: meta.etag };
    return { stats: createEmptyLikesStats(), etag: meta.etag };
  }

  try {
    const parsed = (await res.json()) as unknown;
    const stats = normalizeStats(parsed);
    setLikesMemCache(meta.etag, stats);
    return { stats, etag: meta.etag };
  } catch {
    return { stats: createEmptyLikesStats(), etag: meta.etag };
  }
}

export async function mutatePortfolioLikes(
  updater: (current: PortfolioLikesStats) => {
    changed: boolean;
    nextStats: PortfolioLikesStats;
  }
): Promise<PortfolioLikesStats> {
  for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt++) {
    const { stats, etag } = await readPortfolioLikes();
    const { changed, nextStats } = updater(stats);
    if (!changed) return stats;

    try {
      await put(LIKES_BLOB_PATHNAME, JSON.stringify(nextStats), {
        access: "public",
        addRandomSuffix: false,
        contentType: "application/json",
        cacheControlMaxAge: 0,
        ...(etag
          ? { allowOverwrite: true, ifMatch: etag }
          : { allowOverwrite: false }),
      });

      const updatedMeta = await head(LIKES_BLOB_PATHNAME).catch(() => null);
      setLikesMemCache(updatedMeta?.etag ?? null, nextStats);
      return nextStats;
    } catch (err) {
      if (
        (err instanceof BlobPreconditionFailedError || !etag) &&
        attempt < MAX_CAS_ATTEMPTS - 1
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new Error(
    "Could not persist appreciation update due to concurrent traffic."
  );
}
