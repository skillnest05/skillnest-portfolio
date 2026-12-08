import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  BlobServiceRateLimited,
  head,
  list,
  put,
} from "@vercel/blob";
import {
  createEmptyLikesStats,
  isValidReactionTag,
  REACTION_TAGS,
  type PortfolioLikesStats,
  type ReactionTag,
} from "@/lib/likes-types";
import {
  claimRedisIpLike,
  getLikesRedisConfig,
  hasRedisIpRecentlyLiked,
  mutateRedisPortfolioLikes,
  readRedisPortfolioLikes,
  releaseRedisIpLike,
  type LikesMutationDelta,
} from "@/lib/likes-redis";

export type { LikesMutationDelta };

// Stored intentionally outside "media/" so /api/media and /media never list these files
const LIKES_BLOB_PATHNAME = "system/portfolio-likes.json";
const LIKES_SHARD_PREFIX = "system/portfolio-likes-shards/";
const SHARD_COUNT = 16;
const READ_CACHE_TTL_MS = 5000;
export const LIKE_COOKIE_NAME = "skn_like_state_v1";
const MAX_CAS_ATTEMPTS = 12;
const IP_DEDUP_WINDOW_MS = 60 * 60_000;
const MAX_IP_DEDUP_ENTRIES = 2000;

export interface LikeCookiePayload {
  liked: boolean;
  tag?: ReactionTag;
  ts: number;
}

interface ShardDeltaPayload {
  totalLikes: number;
  reactions: Record<ReactionTag, number>;
  lastLikedAt: string | null;
}

interface LikesBaseMemCache {
  etag: string | null;
  stats: PortfolioLikesStats;
}

interface LikesAggMemCache {
  fetchedAt: number;
  stats: PortfolioLikesStats;
}

interface QueuedDeltaItem {
  delta: LikesMutationDelta;
  resolve: (stats: PortfolioLikesStats) => void;
  reject: (err: unknown) => void;
}

function isBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      process.env.VERCEL_BLOB_READ_WRITE_TOKEN?.trim()
  );
}

/** Ensures at least one durable likes backend (Redis/KV or Vercel Blob) is configured. */
export function ensureLikesStorageConfigured(): NextResponse | null {
  if (getLikesRedisConfig() || isBlobConfigured()) {
    return null;
  }
  return NextResponse.json(
    {
      error:
        "Portfolio appreciation storage is not configured yet. Add UPSTASH_REDIS_REST_URL/TOKEN (or BLOB_READ_WRITE_TOKEN) to .env.local.",
    },
    { status: 503 }
  );
}

function getBaseMemCache(): LikesBaseMemCache | null {
  const g = globalThis as unknown as {
    __skillnestLikesBaseCache?: LikesBaseMemCache;
  };
  return g.__skillnestLikesBaseCache ?? null;
}

function setBaseMemCache(etag: string | null, stats: PortfolioLikesStats): void {
  const g = globalThis as unknown as {
    __skillnestLikesBaseCache?: LikesBaseMemCache;
  };
  g.__skillnestLikesBaseCache = { etag, stats };
}

function getShardCache(): Map<
  string,
  { etag: string; shard: ShardDeltaPayload }
> {
  const g = globalThis as unknown as {
    __skillnestLikesShardCache?: Map<
      string,
      { etag: string; shard: ShardDeltaPayload }
    >;
  };
  if (!g.__skillnestLikesShardCache) {
    g.__skillnestLikesShardCache = new Map();
  }
  return g.__skillnestLikesShardCache;
}

function getAggMemCache(): LikesAggMemCache | null {
  const g = globalThis as unknown as {
    __skillnestLikesAggCache?: LikesAggMemCache;
  };
  return g.__skillnestLikesAggCache ?? null;
}

function setAggMemCache(stats: PortfolioLikesStats): void {
  const g = globalThis as unknown as {
    __skillnestLikesAggCache?: LikesAggMemCache;
  };
  g.__skillnestLikesAggCache = { fetchedAt: Date.now(), stats };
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
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim() ||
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

function pruneAndClaimMemoryIp(hashed: string, now: number): boolean {
  const store = getLikedIpStore();
  const existingTs = store.get(hashed);
  if (existingTs !== undefined) {
    if (now - existingTs < IP_DEDUP_WINDOW_MS) {
      return false;
    }
    store.delete(hashed);
  }

  if (store.size >= MAX_IP_DEDUP_ENTRIES) {
    for (const [k, ts] of store) {
      if (now - ts >= IP_DEDUP_WINDOW_MS) {
        store.delete(k);
      }
    }
    if (store.size >= MAX_IP_DEDUP_ENTRIES) {
      const oldest = store.keys().next().value;
      if (oldest) store.delete(oldest);
    }
  }

  store.delete(hashed);
  store.set(hashed, now);
  return true;
}

export async function hasIpRecentlyLiked(ip: string): Promise<boolean> {
  const hashed = hashIpForDedup(ip);
  if (!hashed) return false;

  const redisConfig = getLikesRedisConfig();
  if (redisConfig) {
    try {
      return await hasRedisIpRecentlyLiked(redisConfig, hashed);
    } catch {
      // Fall back cleanly to instance memory on transient Redis dedup read error
    }
  }

  const store = getLikedIpStore();
  const ts = store.get(hashed);
  if (!ts) return false;
  if (Date.now() - ts >= IP_DEDUP_WINDOW_MS) {
    store.delete(hashed);
    return false;
  }
  return true;
}

/**
 * Atomically claims a temporary IP deduplication slot before persistence so
 * simultaneous bursts from the same IP cannot double-increment the counter.
 */
export async function claimIpLike(ip: string): Promise<boolean> {
  const hashed = hashIpForDedup(ip);
  if (!hashed) return true;

  const redisConfig = getLikesRedisConfig();
  if (redisConfig) {
    try {
      return await claimRedisIpLike(
        redisConfig,
        hashed,
        Math.ceil(IP_DEDUP_WINDOW_MS / 1000)
      );
    } catch {
      // Fall back to instance memory dedup if Redis claim is unreachable
    }
  }

  return pruneAndClaimMemoryIp(hashed, Date.now());
}

export async function releaseIpLike(ip: string): Promise<void> {
  const hashed = hashIpForDedup(ip);
  if (!hashed) return;

  getLikedIpStore().delete(hashed);
  const redisConfig = getLikesRedisConfig();
  if (redisConfig) {
    await releaseRedisIpLike(redisConfig, hashed).catch(() => {});
  }
}

export async function markIpRecentlyLiked(ip: string): Promise<void> {
  await claimIpLike(ip);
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

function createEmptyShardDelta(): ShardDeltaPayload {
  const reactions = {} as Record<ReactionTag, number>;
  for (const tag of REACTION_TAGS) {
    reactions[tag] = 0;
  }
  return {
    totalLikes: 0,
    reactions,
    lastLikedAt: null,
  };
}

/** Keeps signed integer deltas intact inside shards so cross-shard tag swaps balance on read. */
function normalizeShardDelta(raw: unknown): ShardDeltaPayload {
  const empty = createEmptyShardDelta();
  if (!raw || typeof raw !== "object") return empty;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.totalLikes === "number" && Number.isFinite(obj.totalLikes)) {
    empty.totalLikes = Math.trunc(obj.totalLikes);
  }

  const rawReactions =
    obj.reactions && typeof obj.reactions === "object"
      ? (obj.reactions as Record<string, unknown>)
      : {};
  for (const tag of REACTION_TAGS) {
    const v = rawReactions[tag];
    empty.reactions[tag] =
      typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : 0;
  }

  empty.lastLikedAt =
    typeof obj.lastLikedAt === "string" &&
    Number.isFinite(Date.parse(obj.lastLikedAt))
      ? obj.lastLikedAt
      : null;
  return empty;
}

function pickLatestIsoTimestamp(
  a: string | null | undefined,
  b: string | null | undefined
): string | null {
  const tsA = a ? Date.parse(a) : NaN;
  const tsB = b ? Date.parse(b) : NaN;
  if (!Number.isFinite(tsA)) return Number.isFinite(tsB) ? (b ?? null) : null;
  if (!Number.isFinite(tsB)) return a ?? null;
  return tsB > tsA ? (b ?? null) : (a ?? null);
}

function getShardPathname(shardIdx: number): string {
  return `${LIKES_SHARD_PREFIX}shard-${String(shardIdx).padStart(2, "0")}.json`;
}

async function readBaseBlobStats(): Promise<PortfolioLikesStats> {
  let meta;
  try {
    meta = await head(LIKES_BLOB_PATHNAME);
  } catch (err) {
    if (err instanceof BlobNotFoundError) {
      return createEmptyLikesStats();
    }
    throw err;
  }

  const cached = getBaseMemCache();
  if (cached && cached.etag && cached.etag === meta.etag) {
    return cached.stats;
  }

  const res = await fetch(`${meta.url}?v=${encodeURIComponent(meta.etag)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(
      `Failed to fetch base portfolio likes blob (${res.status}).`
    );
  }

  let parsed: unknown;
  try {
    parsed = (await res.json()) as unknown;
  } catch (err) {
    throw new Error(
      `Failed to parse base portfolio likes blob: ${err instanceof Error ? err.message : "invalid JSON"}`
    );
  }

  const stats = normalizeStats(parsed);
  setBaseMemCache(meta.etag, stats);
  return stats;
}

async function readShardByMeta(
  pathname: string,
  url: string,
  etag: string
): Promise<ShardDeltaPayload> {
  const cache = getShardCache();
  const cached = cache.get(pathname);
  if (cached && cached.etag === etag) {
    return cached.shard;
  }

  const res = await fetch(`${url}?v=${encodeURIComponent(etag)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(
      `Failed to fetch portfolio likes shard ${pathname} (${res.status}).`
    );
  }

  let parsed: unknown;
  try {
    parsed = (await res.json()) as unknown;
  } catch (err) {
    throw new Error(
      `Failed to parse portfolio likes shard ${pathname}: ${err instanceof Error ? err.message : "invalid JSON"}`
    );
  }

  const shard = normalizeShardDelta(parsed);
  cache.set(pathname, { etag, shard });
  return shard;
}

async function listAllShardBlobs() {
  const blobs: Array<{ pathname: string; url: string; etag: string }> = [];
  let cursor: string | undefined;

  do {
    const page = await list({
      prefix: LIKES_SHARD_PREFIX,
      limit: 100,
      ...(cursor ? { cursor } : {}),
    });
    for (const item of page.blobs) {
      blobs.push({
        pathname: item.pathname,
        url: item.url,
        etag: item.etag,
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return blobs;
}

async function fetchBlobAggregatedStatsFresh(): Promise<PortfolioLikesStats> {
  const g = globalThis as unknown as {
    __skillnestLikesReadInFlight?: Promise<PortfolioLikesStats> | null;
  };
  if (g.__skillnestLikesReadInFlight) {
    return g.__skillnestLikesReadInFlight;
  }

  const task = (async () => {
    const [base, shardBlobs] = await Promise.all([
      readBaseBlobStats(),
      listAllShardBlobs(),
    ]);

    const shardPayloads = await Promise.all(
      shardBlobs.map((b) => readShardByMeta(b.pathname, b.url, b.etag))
    );

    const combined = createEmptyLikesStats();
    let total = base.totalLikes;
    let lastLikedAt = base.lastLikedAt;

    const reactionSums = {} as Record<ReactionTag, number>;
    for (const tag of REACTION_TAGS) {
      reactionSums[tag] = base.reactions[tag] ?? 0;
    }

    for (const shard of shardPayloads) {
      total += shard.totalLikes;
      lastLikedAt = pickLatestIsoTimestamp(lastLikedAt, shard.lastLikedAt);
      for (const tag of REACTION_TAGS) {
        reactionSums[tag] += shard.reactions[tag] ?? 0;
      }
    }

    combined.totalLikes = Math.max(0, Math.floor(total));
    combined.lastLikedAt = lastLikedAt;
    for (const tag of REACTION_TAGS) {
      combined.reactions[tag] = Math.max(0, Math.floor(reactionSums[tag]));
    }

    setAggMemCache(combined);
    return combined;
  })();

  g.__skillnestLikesReadInFlight = task;
  try {
    return await task;
  } finally {
    if (g.__skillnestLikesReadInFlight === task) {
      g.__skillnestLikesReadInFlight = null;
    }
  }
}

async function readBlobAggregatedStats(options?: {
  bypassTtl?: boolean;
}): Promise<{ stats: PortfolioLikesStats; etag: string | null }> {
  if (!options?.bypassTtl) {
    const cached = getAggMemCache();
    if (cached && Date.now() - cached.fetchedAt < READ_CACHE_TTL_MS) {
      return { stats: cached.stats, etag: null };
    }
  }
  const stats = await fetchBlobAggregatedStatsFresh();
  return { stats, etag: null };
}

function mergeDeltaList(items: LikesMutationDelta[]): LikesMutationDelta {
  const reactionDeltas: Partial<Record<ReactionTag, number>> = {};
  let totalLikesDelta = 0;
  let lastLikedAt: string | null = null;

  for (const item of items) {
    totalLikesDelta += Math.trunc(item.totalLikesDelta || 0);
    lastLikedAt = pickLatestIsoTimestamp(lastLikedAt, item.lastLikedAt);
    for (const tag of REACTION_TAGS) {
      const val = Math.trunc(item.reactionDeltas[tag] ?? 0);
      if (val !== 0) {
        reactionDeltas[tag] = (reactionDeltas[tag] ?? 0) + val;
      }
    }
  }

  return {
    totalLikesDelta,
    reactionDeltas,
    lastLikedAt,
  };
}

function applyDeltaToShard(
  current: ShardDeltaPayload,
  delta: LikesMutationDelta
): ShardDeltaPayload {
  const reactions = { ...current.reactions };
  for (const tag of REACTION_TAGS) {
    reactions[tag] =
      (reactions[tag] ?? 0) + Math.trunc(delta.reactionDeltas[tag] ?? 0);
  }
  return {
    totalLikes: current.totalLikes + Math.trunc(delta.totalLikesDelta || 0),
    reactions,
    lastLikedAt: pickLatestIsoTimestamp(current.lastLikedAt, delta.lastLikedAt),
  };
}

function isNoopDelta(delta: LikesMutationDelta): boolean {
  if ((delta.totalLikesDelta || 0) !== 0 || delta.lastLikedAt) return false;
  for (const tag of REACTION_TAGS) {
    if ((delta.reactionDeltas[tag] ?? 0) !== 0) return false;
  }
  return true;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function commitCombinedDeltaToShards(
  delta: LikesMutationDelta
): Promise<void> {
  let shardIdx = Math.floor(Math.random() * SHARD_COUNT);
  const shardCache = getShardCache();

  for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt++) {
    if (attempt > 0 && attempt % 3 === 0) {
      const hop = 1 + Math.floor(Math.random() * (SHARD_COUNT - 1));
      shardIdx = (shardIdx + hop) % SHARD_COUNT;
    }

    const shardPath = getShardPathname(shardIdx);
    let etag: string | null = null;
    let shardUrl: string | null = null;

    try {
      const meta = await head(shardPath);
      etag = meta.etag;
      shardUrl = meta.url;
    } catch (err) {
      if (!(err instanceof BlobNotFoundError)) {
        throw err;
      }
    }

    let stage: "read" | "put" = "read";
    try {
      const current =
        etag && shardUrl
          ? await readShardByMeta(shardPath, shardUrl, etag)
          : createEmptyShardDelta();

      stage = "put";
      const nextShard = applyDeltaToShard(current, delta);

      await put(shardPath, JSON.stringify(nextShard), {
        access: "public",
        addRandomSuffix: false,
        contentType: "application/json",
        cacheControlMaxAge: 0,
        ...(etag
          ? { allowOverwrite: true, ifMatch: etag }
          : { allowOverwrite: false }),
      });

      shardCache.delete(shardPath);
      return;
    } catch (err) {
      const isRetryableConflict =
        stage === "read" ||
        err instanceof BlobPreconditionFailedError ||
        err instanceof BlobServiceRateLimited ||
        !etag;

      if (isRetryableConflict && attempt < MAX_CAS_ATTEMPTS - 1) {
        shardCache.delete(shardPath);
        const capMs = Math.min(600, 35 * 2 ** Math.min(attempt, 5));
        await sleep(Math.max(15, Math.floor(Math.random() * capMs)));
        continue;
      }
      throw err;
    }
  }

  throw new Error(
    "Could not persist appreciation update due to concurrent traffic."
  );
}

async function enqueueCoalescedDelta(
  channel: "blob" | "redis",
  delta: LikesMutationDelta,
  commitAndRead: (combined: LikesMutationDelta) => Promise<PortfolioLikesStats>
): Promise<PortfolioLikesStats> {
  const g = globalThis as unknown as {
    __skillnestLikesBatchChannels?: Map<
      string,
      {
        queue: QueuedDeltaItem[];
        flushing: Promise<void> | null;
      }
    >;
  };
  if (!g.__skillnestLikesBatchChannels) {
    g.__skillnestLikesBatchChannels = new Map();
  }

  let state = g.__skillnestLikesBatchChannels.get(channel);
  if (!state) {
    state = { queue: [], flushing: null };
    g.__skillnestLikesBatchChannels.set(channel, state);
  }

  const activeState = state;

  return new Promise<PortfolioLikesStats>((resolve, reject) => {
    activeState.queue.push({ delta, resolve, reject });

    if (activeState.flushing) return;

    activeState.flushing = (async () => {
      try {
        while (activeState.queue.length > 0) {
          const batch = activeState.queue.splice(0, activeState.queue.length);
          const combined = mergeDeltaList(batch.map((b) => b.delta));

          try {
            const stats = await commitAndRead(combined);
            for (const item of batch) {
              item.resolve(stats);
            }
          } catch (err) {
            for (const item of batch) {
              item.reject(err);
            }
          }
        }
      } finally {
        activeState.flushing = null;
      }
    })();
  });
}

async function seedStatsFromBlobIfPresent(): Promise<PortfolioLikesStats> {
  if (!isBlobConfigured()) return createEmptyLikesStats();
  const { stats: blobStats } = await readBlobAggregatedStats({
    bypassTtl: true,
  });
  return blobStats;
}

const REDIS_READ_CACHE_TTL_MS = 1500;

export async function readPortfolioLikes(): Promise<{
  stats: PortfolioLikesStats;
  etag: string | null;
}> {
  const redisConfig = getLikesRedisConfig();
  if (redisConfig) {
    const g = globalThis as unknown as {
      __skillnestRedisReadCache?: {
        fetchedAt: number;
        stats: PortfolioLikesStats;
      };
      __skillnestRedisReadInFlight?: Promise<PortfolioLikesStats> | null;
    };

    const cached = g.__skillnestRedisReadCache;
    if (cached && Date.now() - cached.fetchedAt < REDIS_READ_CACHE_TTL_MS) {
      return { stats: cached.stats, etag: null };
    }

    if (g.__skillnestRedisReadInFlight) {
      const stats = await g.__skillnestRedisReadInFlight;
      return { stats, etag: null };
    }

    const task = (async () => {
      const stats = await readRedisPortfolioLikes(
        redisConfig,
        seedStatsFromBlobIfPresent
      );
      g.__skillnestRedisReadCache = { fetchedAt: Date.now(), stats };
      return stats;
    })();

    g.__skillnestRedisReadInFlight = task;
    try {
      const stats = await task;
      return { stats, etag: null };
    } finally {
      if (g.__skillnestRedisReadInFlight === task) {
        g.__skillnestRedisReadInFlight = null;
      }
    }
  }

  return readBlobAggregatedStats();
}

export async function mutateLikesStats(
  delta: LikesMutationDelta
): Promise<PortfolioLikesStats> {
  const redisConfig = getLikesRedisConfig();
  if (redisConfig) {
    return enqueueCoalescedDelta("redis", delta, async (combined) => {
      const stats = isNoopDelta(combined)
        ? await readRedisPortfolioLikes(redisConfig, seedStatsFromBlobIfPresent)
        : await mutateRedisPortfolioLikes(
            redisConfig,
            combined,
            seedStatsFromBlobIfPresent
          );
      const g = globalThis as unknown as {
        __skillnestRedisReadCache?: {
          fetchedAt: number;
          stats: PortfolioLikesStats;
        };
      };
      g.__skillnestRedisReadCache = { fetchedAt: Date.now(), stats };
      return stats;
    });
  }

  return enqueueCoalescedDelta("blob", delta, async (combined) => {
    if (!isNoopDelta(combined)) {
      await commitCombinedDeltaToShards(combined);
    }
    const { stats } = await readBlobAggregatedStats({
      bypassTtl: true,
    });
    return stats;
  });
}
