import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  enforceSameOriginIfBrowser,
  ensureBlobConfigured,
  getClientIp,
} from "@/lib/media-server";
import {
  hasIpRecentlyLiked,
  LIKE_COOKIE_NAME,
  markIpRecentlyLiked,
  mutatePortfolioLikes,
  readPortfolioLikes,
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

  const blobError = ensureBlobConfigured();
  if (blobError) {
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

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request payload too large." },
      { status: 413 }
    );
  }

  const rateError = checkRateLimit("likes-write", request, 12, 15 * 60_000);
  if (rateError) return rateError;

  const blobError = ensureBlobConfigured();
  if (blobError) return blobError;

  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    tag?: unknown;
  } | null;

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const action = body.action === "react" ? "react" : body.action === "like" ? "like" : null;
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
      if (existingCookie?.liked || hasIpRecentlyLiked(clientIp)) {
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

      const stats = await mutatePortfolioLikes((current) => ({
        changed: true,
        nextStats: {
          totalLikes: current.totalLikes + 1,
          reactions: { ...current.reactions },
          lastLikedAt: new Date().toISOString(),
        },
      }));

      markIpRecentlyLiked(clientIp);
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
    const isAlreadyLiked = Boolean(existingCookie?.liked) || hasIpRecentlyLiked(clientIp);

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

    const stats = await mutatePortfolioLikes((current) => {
      const updatedReactions = { ...current.reactions };
      if (oldTag) {
        updatedReactions[oldTag] = Math.max(0, updatedReactions[oldTag] - 1);
      }
      if (nextTag) {
        updatedReactions[nextTag] = (updatedReactions[nextTag] ?? 0) + 1;
      }

      return {
        changed: true,
        nextStats: {
          totalLikes: isAlreadyLiked ? current.totalLikes : current.totalLikes + 1,
          reactions: updatedReactions,
          lastLikedAt: isAlreadyLiked
            ? current.lastLikedAt
            : new Date().toISOString(),
        },
      };
    });

    markIpRecentlyLiked(clientIp);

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
