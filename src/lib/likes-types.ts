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
