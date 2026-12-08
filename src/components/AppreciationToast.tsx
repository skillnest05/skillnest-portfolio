"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { socialLinks } from "@/lib/data";
import { SocialIcon } from "@/components/ui/SocialIcon";
import MaterialIcon from "@/components/ui/MaterialIcon";
import {
  createEmptyLikesStats,
  REACTION_TAGS,
  type PortfolioLikesStats,
  type ReactionTag,
} from "@/lib/likes-types";

const STORAGE_KEY = "skillnest_appreciation_v1";
const PREFETCH_SCROLL_RATIO = 0.35;
const TAB_REARM_MS = 10_000;
const TRANSIENT_RETRY_DELAYS_MS = [350, 950];

async function postLikeWithRetry(
  payload: Record<string, unknown>
): Promise<Response | null> {
  for (let attempt = 0; attempt <= TRANSIENT_RETRY_DELAYS_MS.length; attempt++) {
    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok || res.status < 500) {
        return res;
      }
    } catch {
      // Retry transient network errors below
    }

    if (attempt < TRANSIENT_RETRY_DELAYS_MS.length) {
      const baseDelay = TRANSIENT_RETRY_DELAYS_MS[attempt];
      const jitter = Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter));
    }
  }
  return null;
}

const CELEBRATION_SPARKLES = [
  { x: -34, y: -28, color: "#7c3aed", size: 6 },
  { x: -16, y: -38, color: "#f43f5e", size: 5 },
  { x: 14, y: -36, color: "#6366f1", size: 6 },
  { x: 34, y: -24, color: "#10b981", size: 5 },
  { x: 38, y: 4, color: "#7c3aed", size: 5 },
  { x: -36, y: 8, color: "#10b981", size: 5 },
  { x: -24, y: 28, color: "#6366f1", size: 4 },
  { x: 24, y: 26, color: "#f43f5e", size: 5 },
];

type ToastState = "hidden" | "prompt" | "liked";

interface LikesApiResponse {
  ok?: boolean;
  liked?: boolean;
  myTag?: ReactionTag | null;
  stats?: PortfolioLikesStats;
}

export default function AppreciationToast() {
  const [viewState, setViewState] = useState<ToastState>("hidden");
  const [stats, setStats] = useState<PortfolioLikesStats>(createEmptyLikesStats);
  const [selectedTag, setSelectedTag] = useState<ReactionTag | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [burstActive, setBurstActive] = useState(false);

  const pendingLikeRef = useRef<Promise<void> | null>(null);
  const mutationSeqRef = useRef(0);
  const dismissedThisVisitRef = useRef(false);
  const viewStateRef = useRef<ToastState>("hidden");
  viewStateRef.current = viewState;

  useEffect(() => {
    const isAlreadyLikedLocally = (): boolean => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === "liked") return true;
        if (saved === "dismissed") {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }
      return false;
    };

    if (isAlreadyLikedLocally()) return;

    let cachedResponse: LikesApiResponse | null = null;
    let inFlightFetch: Promise<LikesApiResponse | null> | null = null;
    let revealTriggered = false;
    let settleTimer: number | null = null;
    let hiddenSince: number | null = null;
    const controller = new AbortController();

    const fetchLikesOnce = (): Promise<LikesApiResponse | null> => {
      if (cachedResponse) return Promise.resolve(cachedResponse);
      if (inFlightFetch) return inFlightFetch;

      inFlightFetch = fetch("/api/likes", {
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async (res) => {
          if (!res.ok) return null;
          const payload = (await res.json()) as LikesApiResponse;
          cachedResponse = payload;
          if (payload.stats) setStats(payload.stats);
          if (payload.liked) {
            try {
              window.localStorage.setItem(STORAGE_KEY, "liked");
            } catch {}
          }
          return payload;
        })
        .catch(() => null);

      return inFlightFetch;
    };

    const checkScrollProgress = () => {
      if (dismissedThisVisitRef.current || isAlreadyLikedLocally()) return;
      if (viewStateRef.current !== "hidden") return;

      const doc = document.documentElement;
      const totalHeight = Math.max(doc.scrollHeight, 1);
      const progress = (window.scrollY + window.innerHeight) / totalHeight;

      const servicesEl = document.getElementById("services");
      const servicesRect = servicesEl?.getBoundingClientRect();

      // Prefetch silently as visitor nears Projects / Services so reveal is instant
      if (
        (progress >= PREFETCH_SCROLL_RATIO ||
          (servicesRect && servicesRect.top <= window.innerHeight * 1.25)) &&
        !cachedResponse &&
        !inFlightFetch
      ) {
        void fetchLikesOnce();
      }

      // Reveal only after at least half of the #services section has passed in scrolling
      const passedHalfServices = Boolean(
        servicesRect &&
          servicesRect.height > 100 &&
          servicesRect.top + servicesRect.height * 0.5 <=
            window.innerHeight * 0.6
      );

      if (revealTriggered || !passedHalfServices) return;
      revealTriggered = true;

      settleTimer = window.setTimeout(async () => {
        if (dismissedThisVisitRef.current || isAlreadyLikedLocally()) return;
        const payload = await fetchLikesOnce();
        if (!payload || payload.liked) return;
        setViewState("prompt");
      }, 250);
    };

    // Mobile browsers often keep tabs alive in memory/BFCache when reopened later
    const rearmIfUnliked = () => {
      if (isAlreadyLikedLocally() || cachedResponse?.liked) return;
      if (viewStateRef.current === "hidden" && dismissedThisVisitRef.current) {
        dismissedThisVisitRef.current = false;
        revealTriggered = false;
        cachedResponse = null;
        inFlightFetch = null;
        checkScrollProgress();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hiddenSince = Date.now();
      } else if (hiddenSince && Date.now() - hiddenSince >= TAB_REARM_MS) {
        hiddenSince = null;
        rearmIfUnliked();
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        rearmIfUnliked();
      }
    };

    window.addEventListener("scroll", checkScrollProgress, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", handlePageShow);
    checkScrollProgress();

    return () => {
      window.removeEventListener("scroll", checkScrollProgress);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", handlePageShow);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      controller.abort();
    };
  }, []);

  const handleDismiss = () => {
    dismissedThisVisitRef.current = true;
    if (viewState === "liked") {
      try {
        window.localStorage.setItem(STORAGE_KEY, "liked");
      } catch {}
    }
    setViewState("hidden");
  };

  const handleLikeClick = async () => {
    if (submitting || viewState === "liked") return;
    setSubmitting(true);
    setBurstActive(true);
    window.setTimeout(() => setBurstActive(false), 950);
    const seq = ++mutationSeqRef.current;

    try {
      window.localStorage.setItem(STORAGE_KEY, "liked");
    } catch {}

    setViewState("liked");
    setStats((prev) => ({
      ...prev,
      totalLikes: prev.totalLikes + 1,
      lastLikedAt: new Date().toISOString(),
    }));

    const requestPromise = (async () => {
      try {
        const res = await postLikeWithRetry({ action: "like" });
        if (res?.ok && seq === mutationSeqRef.current) {
          const payload = (await res.json()) as LikesApiResponse;
          if (payload.stats) setStats(payload.stats);
          if (payload.myTag) setSelectedTag(payload.myTag);
        }
      } catch {
        // Keep appreciative follow UI visible cleanly even if network drops
      } finally {
        pendingLikeRef.current = null;
        setSubmitting(false);
      }
    })();

    pendingLikeRef.current = requestPromise;
    await requestPromise;
  };

  const handleTagClick = async (tag: ReactionTag) => {
    if (selectedTag === tag) return;
    const prevTag = selectedTag;
    const seq = ++mutationSeqRef.current;
    setSelectedTag(tag);

    setStats((prev) => {
      const nextReactions = { ...prev.reactions };
      if (prevTag) {
        nextReactions[prevTag] = Math.max(0, nextReactions[prevTag] - 1);
      }
      nextReactions[tag] = (nextReactions[tag] ?? 0) + 1;
      return { ...prev, reactions: nextReactions };
    });

    try {
      if (pendingLikeRef.current) {
        await pendingLikeRef.current;
      }
      const res = await postLikeWithRetry({ action: "react", tag });
      if (res?.ok && seq === mutationSeqRef.current) {
        const payload = (await res.json()) as LikesApiResponse;
        if (payload.stats) setStats(payload.stats);
        if (payload.myTag) setSelectedTag(payload.myTag);
      }
    } catch {
      // Ignore silent background sync error
    }
  };

  return (
    <AnimatePresence>
      {viewState !== "hidden" && (
        <m.aside
          role="region"
          aria-live="polite"
          aria-label="Portfolio appreciation"
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="fixed bottom-5 left-4 right-20 sm:left-8 sm:right-auto sm:w-[368px] z-40 rounded-3xl neu-raised bg-surface/95 backdrop-blur-md p-4 sm:p-5 text-on-surface"
        >
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-2xl bg-surface shadow-inner flex items-center justify-center shrink-0">
                {/* Celebration radial sparkle burst on like */}
                {burstActive && (
                  <>
                    <m.span
                      aria-hidden="true"
                      initial={{ scale: 0.5, opacity: 0.85 }}
                      animate={{ scale: 2.2, opacity: 0 }}
                      transition={{ duration: 0.65, ease: "easeOut" }}
                      className="absolute inset-0 rounded-2xl border-2 border-rose-400 pointer-events-none"
                    />
                    {CELEBRATION_SPARKLES.map((sp, idx) => (
                      <m.span
                        key={idx}
                        aria-hidden="true"
                        initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                        animate={{
                          x: sp.x,
                          y: sp.y,
                          scale: [0.4, 1.25, 0],
                          opacity: [1, 1, 0],
                        }}
                        transition={{ duration: 0.72, ease: "easeOut" }}
                        className="absolute rounded-full pointer-events-none"
                        style={{
                          width: `${sp.size}px`,
                          height: `${sp.size}px`,
                          backgroundColor: sp.color,
                        }}
                      />
                    ))}
                  </>
                )}

                <m.span
                  animate={
                    burstActive
                      ? { scale: [1, 1.45, 0.9, 1.15, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.55 }}
                  className={
                    viewState === "liked" ? "text-rose-500" : "text-tertiary"
                  }
                >
                  <MaterialIcon
                    name={
                      viewState === "liked" ? "favorite" : "favorite_outline"
                    }
                    className="text-xl"
                  />
                </m.span>
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-headline font-bold text-on-surface leading-tight truncate">
                  {viewState === "liked"
                    ? "Thank you for the like!"
                    : "Enjoying my portfolio?"}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] font-mono text-on-surface-variant">
                  {stats.totalLikes > 0 ? (
                    <span className="inline-flex items-center gap-1 text-tertiary font-semibold">
                      <MaterialIcon name="verified" className="text-xs" />
                      <span>
                        {stats.totalLikes}{" "}
                        {stats.totalLikes === 1 ? "like" : "likes"}
                      </span>
                    </span>
                  ) : (
                    <span>Be the first to leave a like</span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              suppressHydrationWarning
              aria-label="Close portfolio appreciation prompt"
              onClick={handleDismiss}
              className="w-8 h-8 rounded-full neu-raised bg-surface text-on-surface-variant hover:text-tertiary flex items-center justify-center cursor-pointer shrink-0 transition-transform hover:scale-105"
            >
              <MaterialIcon name="close" className="text-base" />
            </button>
          </div>

          <AnimatePresence mode="wait">
            {viewState === "prompt" ? (
              <m.div
                key="prompt-body"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="mt-3 space-y-3"
              >
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  If you like my services &amp; builds, tap Like below to
                  support SKILLNEST and connect.
                </p>

                <button
                  type="button"
                  suppressHydrationWarning
                  disabled={submitting}
                  onClick={handleLikeClick}
                  className="w-full h-10 rounded-xl neu-raised-fab bg-tertiary text-on-tertiary hover:bg-tertiary-container hover:text-on-tertiary-container font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer group active:scale-[0.98]"
                >
                  <MaterialIcon
                    name="favorite"
                    className="text-base transition-transform group-hover:scale-110"
                  />
                  <span>Like Portfolio</span>
                </button>
              </m.div>
            ) : (
              <m.div
                key="liked-body"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="mt-3 pt-3 border-t border-outline-variant/40 space-y-3"
              >
                {/* Optional 1-tap feedback tags to keep social proof authentic */}
                <div>
                  <span className="block text-[10px] font-label font-semibold uppercase tracking-wider text-outline mb-1.5">
                    Tap a highlight (optional)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {REACTION_TAGS.map((tag) => {
                      const isPicked = selectedTag === tag;
                      const count = stats.reactions[tag] ?? 0;
                      return (
                        <button
                          key={tag}
                          type="button"
                          suppressHydrationWarning
                          aria-pressed={isPicked}
                          onClick={() => handleTagClick(tag)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer inline-flex items-center gap-1 ${
                            isPicked
                              ? "neu-inset bg-surface text-tertiary font-semibold"
                              : "neu-raised bg-surface text-on-surface-variant hover:text-tertiary"
                          }`}
                        >
                          <span>{tag}</span>
                          {count > 0 && (
                            <span className="font-mono text-[10px] opacity-80">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Social Follow Row */}
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-label font-semibold uppercase tracking-wider text-outline">
                    Follow my builds &amp; connect
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {socialLinks.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        aria-label={`Follow Dheeraj on ${link.label}`}
                        rel="noreferrer"
                        target="_blank"
                        className="neu-raised px-2.5 py-1.5 rounded-xl bg-surface text-on-surface-variant hover:text-tertiary hover:scale-[1.03] transition-all inline-flex items-center gap-1.5 text-[11px] font-semibold"
                      >
                        <SocialIcon type={link.icon} className="w-3.5 h-3.5" />
                        <span>{link.label}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </m.aside>
      )}
    </AnimatePresence>
  );
}
