export const REACTION_TAGS = [
  "Clean UI",
  "Cool 3D",
  "Strong AI",
  "Great Builds",
] as const;

export type ReactionTag = (typeof REACTION_TAGS)[number];

export interface PortfolioLikesStats {
  totalLikes: number;
  reactions: Record<ReactionTag, number>;
  lastLikedAt: string | null;
}

export function createEmptyLikesStats(): PortfolioLikesStats {
  return {
    totalLikes: 0,
    reactions: {
      "Clean UI": 0,
      "Cool 3D": 0,
      "Strong AI": 0,
      "Great Builds": 0,
    },
    lastLikedAt: null,
  };
}

export function isValidReactionTag(value: unknown): value is ReactionTag {
  return (
    typeof value === "string" &&
    (REACTION_TAGS as readonly string[]).includes(value)
  );
}

export function formatRelativeLikeTime(iso: string | null): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return "recently";
}
