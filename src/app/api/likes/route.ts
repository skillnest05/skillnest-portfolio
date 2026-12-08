import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  enforceSameOriginIfBrowser,
  getClientIp,
  readBodyWithinLimit,
} from "@/lib/media-server";
import {
  claimIpLike,
  ensureLikesStorageConfigured,
  hasIpRecentlyLiked,
  LIKE_COOKIE_NAME,
  mutateLikesStats,
  readPortfolioLikes,
  releaseIpLike,
  signLikeCookie,
  verifyLikeCookie,
  type LikeCookiePayload,
} from "@/lib/likes-server";
import {
  createEmptyLikesStats,
  isValidReactionTag,
  type ReactionTag,
} from "@/lib/likes-types";

const MAX_BODY_BYTES = 2048;
const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365;

function attachLikeCookie(
  response: NextResponse,
  payload: LikeCookiePayload
): void {
  const signed = signLikeCookie(payload);
  if (!signed) return;
  response.cookies.set({
    name: LIKE_COOKIE_NAME,
    value: signed,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SEC,
  });
}

export async function GET(request: NextRequest) {
  const rateError = checkRateLimit("likes-read", request, 120, 60_000);
  if (rateError) return rateError;

  const cookieState = verifyLikeCookie(
    request.cookies.get(LIKE_COOKIE_NAME)?.value
  );

  const storageError = ensureLikesStorageConfigured();
  if (storageError) {
    return NextResponse.json({
      ok: true,
      configured: false,
      liked: Boolean(cookieState?.liked),
      myTag: cookieState?.tag ?? null,
      stats: createEmptyLikesStats(),
    });
  }

  try {
    const { stats } = await readPortfolioLikes();
    return NextResponse.json({
      ok: true,
      configured: true,
      liked: Boolean(cookieState?.liked),
      myTag: cookieState?.tag ?? null,
      stats,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to read portfolio appreciation stats." },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  const originError = enforceSameOriginIfBrowser(request);
  if (originError) return originError;

  const rateError = checkRateLimit("likes-write", request, 12, 15 * 60_000);
  if (rateError) return rateError;

  const storageError = ensureLikesStorageConfigured();
  if (storageError) return storageError;

  const bodyResult = await readBodyWithinLimit(request, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      {
        error:
          bodyResult.reason === "too_large"
            ? "Request payload too large."
            : "Invalid JSON request body.",
      },
      { status: bodyResult.reason === "too_large" ? 413 : 400 }
    );
  }

  let body: { action?: unknown; tag?: unknown } | null = null;
  try {
    body = bodyResult.text
      ? (JSON.parse(bodyResult.text) as { action?: unknown; tag?: unknown })
      : null;
  } catch {
    body = null;
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const action =
    body.action === "react"
      ? "react"
      : body.action === "like"
        ? "like"
        : null;
  if (!action) {
    return NextResponse.json(
      { error: 'Action must be "like" or "react".' },
      { status: 400 }
    );
  }

  let nextTag: ReactionTag | undefined;
  if (action === "react") {
    if (!isValidReactionTag(body.tag)) {
      return NextResponse.json(
        { error: "Invalid reaction tag." },
        { status: 400 }
      );
    }
    nextTag = body.tag;
  }

  const existingCookie = verifyLikeCookie(
    request.cookies.get(LIKE_COOKIE_NAME)?.value
  );
  const clientIp = getClientIp(request);

  try {
    if (action === "like") {
      if (existingCookie?.liked || (await hasIpRecentlyLiked(clientIp))) {
        const { stats } = await readPortfolioLikes();
        const response = NextResponse.json({
          ok: true,
          alreadyLiked: true,
          liked: true,
          myTag: existingCookie?.tag ?? null,
          stats,
        });
        if (!existingCookie?.liked) {
          attachLikeCookie(response, { liked: true, ts: Date.now() });
        }
        return response;
      }

      const claimed = await claimIpLike(clientIp);
      if (!claimed) {
        const { stats } = await readPortfolioLikes();
        const response = NextResponse.json({
          ok: true,
          alreadyLiked: true,
          liked: true,
          myTag: existingCookie?.tag ?? null,
          stats,
        });
        attachLikeCookie(response, { liked: true, ts: Date.now() });
        return response;
      }

      let stats;
      try {
        stats = await mutateLikesStats({
          totalLikesDelta: 1,
          reactionDeltas: {},
          lastLikedAt: new Date().toISOString(),
        });
      } catch (err) {
        await releaseIpLike(clientIp);
        throw err;
      }

      const nextCookie: LikeCookiePayload = {
        liked: true,
        ts: Date.now(),
      };
      const response = NextResponse.json({
        ok: true,
        alreadyLiked: false,
        liked: true,
        myTag: null,
        stats,
      });
      attachLikeCookie(response, nextCookie);
      return response;
    }

    // action === "react"
    const oldTag = existingCookie?.tag;
    let claimedIp = false;
    let isAlreadyLiked = Boolean(existingCookie?.liked);

    if (!isAlreadyLiked) {
      const claimed = await claimIpLike(clientIp);
      if (claimed) {
        claimedIp = true;
      } else {
        isAlreadyLiked = true;
      }
    }

    if (isAlreadyLiked && oldTag === nextTag) {
      const { stats } = await readPortfolioLikes();
      return NextResponse.json({
        ok: true,
        alreadyLiked: true,
        liked: true,
        myTag: nextTag,
        stats,
      });
    }

    const reactionDeltas: Partial<Record<ReactionTag, number>> = {};
    if (nextTag && oldTag !== nextTag) {
      if (oldTag) {
        reactionDeltas[oldTag] = -1;
      }
      reactionDeltas[nextTag] = 1;
    }

    let stats;
    try {
      stats = await mutateLikesStats({
        totalLikesDelta: isAlreadyLiked ? 0 : 1,
        reactionDeltas,
        lastLikedAt: isAlreadyLiked ? undefined : new Date().toISOString(),
      });
    } catch (err) {
      if (claimedIp) {
        await releaseIpLike(clientIp);
      }
      throw err;
    }

    const nextCookie: LikeCookiePayload = {
      liked: true,
      tag: nextTag,
      ts: existingCookie?.ts ?? Date.now(),
    };
    const response = NextResponse.json({
      ok: true,
      alreadyLiked: isAlreadyLiked,
      liked: true,
      myTag: nextTag ?? null,
      stats,
    });
    attachLikeCookie(response, nextCookie);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to save portfolio appreciation." },
      { status: 502 }
    );
  }
}
