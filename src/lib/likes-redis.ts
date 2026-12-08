import {
  createEmptyLikesStats,
  REACTION_TAGS,
  type PortfolioLikesStats,
  type ReactionTag,
} from "@/lib/likes-types";

export interface RedisRestConfig {
  url: string;
  token: string;
}

export interface LikesMutationDelta {
  totalLikesDelta: number;
  reactionDeltas: Partial<Record<ReactionTag, number>>;
  lastLikedAt?: string | null;
}

const REDIS_STATS_KEY = "skillnest:likes:v1";
const REDIS_SEEDED_KEY = "skillnest:likes:seeded:v1";
const REDIS_IP_PREFIX = "skillnest:likes:ip:";
const REDIS_TIMEOUT_MS = 3500;

interface RedisRestItem {
  result?: unknown;
  error?: string;
}

export function getLikesRedisConfig(): RedisRestConfig | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim() ||
    "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim() ||
    "";

  if (!url || !token) return null;
  return {
    url: url.replace(/\/+$/, ""),
    token,
  };
}

async function runRedisCommand(
  config: RedisRestConfig,
  command: (string | number)[]
): Promise<unknown> {
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis HTTP ${res.status}`);
  }

  const data = (await res.json()) as RedisRestItem;
  if (data.error) {
    throw new Error(`Upstash Redis error: ${data.error}`);
  }
  return data.result;
}

function parseRedisHashArray(raw: unknown): PortfolioLikesStats {
  const stats = createEmptyLikesStats();
  if (!Array.isArray(raw)) return stats;

  for (let i = 0; i + 1 < raw.length; i += 2) {
    const field = String(raw[i] ?? "");
    const value = raw[i + 1];

    if (field === "totalLikes") {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) {
        stats.totalLikes = Math.floor(n);
      }
      continue;
    }

    if (field === "lastLikedAt") {
      if (
        typeof value === "string" &&
        value.length > 0 &&
        Number.isFinite(Date.parse(value))
      ) {
        stats.lastLikedAt = value;
      }
      continue;
    }

    for (const tag of REACTION_TAGS) {
      if (field === tag) {
        const n = Number(value);
        stats.reactions[tag] =
          Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
        break;
      }
    }
  }

  return stats;
}

const SEED_LUA_SCRIPT = `
if redis.call('EXISTS', KEYS[2]) == 1 then
  return 0
end
if redis.call('EXISTS', KEYS[1]) == 0 then
  redis.call('HSET', KEYS[1], 'totalLikes', ARGV[1], 'lastLikedAt', ARGV[2])
  for i = 3, #ARGV, 2 do
    redis.call('HSET', KEYS[1], ARGV[i], ARGV[i + 1])
  end
end
redis.call('SET', KEYS[2], '1')
return 1
`;

const MUTATE_LUA_SCRIPT = `
local totalDelta = tonumber(ARGV[1]) or 0
if totalDelta ~= 0 then
  local curTotal = tonumber(redis.call('HGET', KEYS[1], 'totalLikes') or '0') or 0
  local nextTotal = math.max(0, curTotal + totalDelta)
  redis.call('HSET', KEYS[1], 'totalLikes', tostring(nextTotal))
end
if ARGV[2] ~= '' then
  redis.call('HSET', KEYS[1], 'lastLikedAt', ARGV[2])
end
for i = 3, #ARGV, 2 do
  local field = ARGV[i]
  local delta = tonumber(ARGV[i + 1]) or 0
  if delta ~= 0 then
    local curVal = tonumber(redis.call('HGET', KEYS[1], field) or '0') or 0
    local nextVal = math.max(0, curVal + delta)
    redis.call('HSET', KEYS[1], field, tostring(nextVal))
  end
end
return redis.call('HGETALL', KEYS[1])
`;

function getSeededFlag(): boolean {
  const g = globalThis as unknown as { __skillnestRedisLikesSeeded?: boolean };
  return Boolean(g.__skillnestRedisLikesSeeded);
}

function setSeededFlag(value: boolean): void {
  const g = globalThis as unknown as { __skillnestRedisLikesSeeded?: boolean };
  g.__skillnestRedisLikesSeeded = value;
}

export async function ensureRedisLikesSeeded(
  config: RedisRestConfig,
  seedProvider: () => Promise<PortfolioLikesStats>
): Promise<void> {
  if (getSeededFlag()) return;

  const alreadySeeded = await runRedisCommand(config, ["GET", REDIS_SEEDED_KEY]);
  if (alreadySeeded === "1") {
    setSeededFlag(true);
    return;
  }

  const seed = await seedProvider();
  const args: (string | number)[] = [
    "EVAL",
    SEED_LUA_SCRIPT,
    2,
    REDIS_STATS_KEY,
    REDIS_SEEDED_KEY,
    Math.max(0, Math.floor(seed.totalLikes)),
    seed.lastLikedAt ?? "",
  ];
  for (const tag of REACTION_TAGS) {
    args.push(tag, Math.max(0, Math.floor(seed.reactions[tag] ?? 0)));
  }

  await runRedisCommand(config, args);
  setSeededFlag(true);
}

export async function readRedisPortfolioLikes(
  config: RedisRestConfig,
  seedProvider: () => Promise<PortfolioLikesStats>
): Promise<PortfolioLikesStats> {
  await ensureRedisLikesSeeded(config, seedProvider);
  const rawHash = await runRedisCommand(config, ["HGETALL", REDIS_STATS_KEY]);
  return parseRedisHashArray(rawHash);
}

export async function mutateRedisPortfolioLikes(
  config: RedisRestConfig,
  delta: LikesMutationDelta,
  seedProvider: () => Promise<PortfolioLikesStats>
): Promise<PortfolioLikesStats> {
  await ensureRedisLikesSeeded(config, seedProvider);

  const args: (string | number)[] = [
    "EVAL",
    MUTATE_LUA_SCRIPT,
    1,
    REDIS_STATS_KEY,
    Math.trunc(delta.totalLikesDelta || 0),
    delta.lastLikedAt ?? "",
  ];

  for (const tag of REACTION_TAGS) {
    const tagDelta = Math.trunc(delta.reactionDeltas[tag] ?? 0);
    if (tagDelta !== 0) {
      args.push(tag, tagDelta);
    }
  }

  const rawHash = await runRedisCommand(config, args);
  return parseRedisHashArray(rawHash);
}

export async function hasRedisIpRecentlyLiked(
  config: RedisRestConfig,
  hashedIp: string
): Promise<boolean> {
  const result = await runRedisCommand(config, [
    "EXISTS",
    `${REDIS_IP_PREFIX}${hashedIp}`,
  ]);
  return result === 1 || result === "1";
}

export async function claimRedisIpLike(
  config: RedisRestConfig,
  hashedIp: string,
  ttlSeconds: number
): Promise<boolean> {
  const result = await runRedisCommand(config, [
    "SET",
    `${REDIS_IP_PREFIX}${hashedIp}`,
    "1",
    "EX",
    Math.max(1, Math.floor(ttlSeconds)),
    "NX",
  ]);
  return result === "OK";
}

export async function releaseRedisIpLike(
  config: RedisRestConfig,
  hashedIp: string
): Promise<void> {
  await runRedisCommand(config, ["DEL", `${REDIS_IP_PREFIX}${hashedIp}`]);
}
