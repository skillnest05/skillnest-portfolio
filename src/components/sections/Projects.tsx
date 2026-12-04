"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { projects, type Project } from "@/lib/data";
import type { MediaAsset } from "@/lib/media-utils";
import MaterialIcon from "@/components/ui/MaterialIcon";

const THEME_CLASSES: Record<
  Project["previewTheme"],
  { pill: string; bar: string; accent: string; dot: string }
> = {
  indigo: {
    pill: "bg-primary-fixed/80 text-on-primary-fixed",
    bar: "bg-primary/25",
    accent: "text-primary",
    dot: "bg-primary",
  },
  violet: {
    pill: "bg-tertiary-fixed/80 text-on-tertiary-fixed",
    bar: "bg-tertiary/25",
    accent: "text-tertiary",
    dot: "bg-tertiary",
  },
  emerald: {
    pill: "bg-emerald-100 text-emerald-700",
    bar: "bg-emerald-500/25",
    accent: "text-emerald-600",
    dot: "bg-emerald-500",
  },
};

/* ── Project Card Preview Banner (supports optional Vercel Blob poster & screen-recording demo) ── */
function ProjectBanner({
  project,
  videoAsset,
  posterAsset,
  onPlayDemo,
}: {
  project: Project;
  videoAsset?: MediaAsset;
  posterAsset?: MediaAsset;
  onPlayDemo: () => void;
}) {
  const theme = THEME_CLASSES[project.previewTheme];

  return (
    <div className="w-full h-full rounded-lg bg-surface flex flex-col p-2.5 sm:p-3 shadow-inner relative overflow-hidden">
      {posterAsset ? (
        <Image
          alt={`${project.title} preview`}
          className="object-cover object-top"
          fill
          unoptimized
          sizes="(max-width: 640px) 268px, 300px"
          loading="lazy"
          src={posterAsset.url}
        />
      ) : videoAsset ? (
        <video
          aria-label={`${project.title} demo video`}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          src={videoAsset.url}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 pb-2 relative z-10">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dot}`} />
              <span className="text-[10px] font-mono font-medium text-on-surface truncate">
                {project.previewCodeLabel}
              </span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${theme.pill}`}
            >
              {project.badge}
            </span>
          </div>

          <div className="flex-1 rounded bg-surface-container-high/70 p-2 sm:p-2.5 flex flex-col justify-between overflow-hidden relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-on-surface truncate">
                {project.subtitle}
              </span>
              <span className={`text-[10px] font-mono font-bold ${theme.accent}`}>
                {project.previewMetric}
              </span>
            </div>

            <div className="space-y-1.5 my-1">
              <div className={`w-4/5 h-1.5 rounded-full ${theme.bar}`} />
              <div className="w-3/5 h-1.5 rounded-full bg-outline-variant/45" />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="h-3.5 rounded bg-surface/90" />
              <div className="h-3.5 rounded bg-surface/90" />
              <div className="h-3.5 rounded bg-surface/90" />
            </div>
          </div>
        </>
      )}

      {videoAsset && (
        <button
          type="button"
          suppressHydrationWarning
          aria-label={`Watch screen recording for ${project.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onPlayDemo();
          }}
          className="absolute inset-0 z-20 flex items-end justify-end p-2 bg-gradient-to-t from-on-surface/45 via-transparent to-transparent hover:from-on-surface/55 transition-colors cursor-pointer group/play"
        >
          <span className="neu-raised px-2.5 py-1 rounded-full bg-surface/95 text-tertiary text-[10px] font-semibold font-label inline-flex items-center gap-1 group-hover/play:scale-105 transition-transform">
            <MaterialIcon name="play_circle" className="text-sm" />
            <span>Watch Demo</span>
          </span>
        </button>
      )}
    </div>
  );
}

/* ── Track Geometry Config ──
 * - Normal / small phones (< 480px): straight-line infinite carousel (z = 0, rotateY = 0)
 * - Big-screen mobiles (480px-639px), tablets (640px-1023px), laptops/desktops (>= 1024px):
 *   top-down parabola z(x) = z0 + deltaZ * (x / xRef)^2 with ends curving into +Z
 */
interface ArcSample {
  s: number;
  x: number;
  z: number;
  angleDeg: number;
}

interface TrackConfig {
  isFlat: boolean;
  cardWidth: number;
  slotArc: number;
  speedPxPerSec: number;
  samples: ArcSample[];
  sMax: number;
}

function buildTrackConfig(containerWidth: number): TrackConfig {
  const isSmallPhone = containerWidth < 480;

  if (isSmallPhone) {
    const cardWidth = Math.min(268, Math.max(220, Math.round(containerWidth * 0.68)));
    const gap = 16;
    const slotArc = cardWidth + gap;
    const sMax = containerWidth * 0.5 + cardWidth * 1.15;

    return {
      isFlat: true,
      cardWidth,
      slotArc,
      speedPxPerSec: 44,
      samples: [],
      sMax,
    };
  }

  const isBigMobile = containerWidth >= 480 && containerWidth < 640;
  const isTablet = containerWidth >= 640 && containerWidth < 1024;

  const cardWidth = isBigMobile ? 230 : isTablet ? 270 : 300;
  const gap = isBigMobile ? 16 : isTablet ? 20 : 22;
  const slotArc = cardWidth + gap;
  const speedPxPerSec = isBigMobile ? 44 : 56;

  const xRef = isBigMobile
    ? Math.max(containerWidth * 0.52, 240)
    : isTablet
      ? Math.max(containerWidth * 0.48, 380)
      : Math.min(Math.max(containerWidth * 0.45, 460), 660);

  const deltaZ = isBigMobile ? 105 : isTablet ? 175 : 215;
  const z0 = 8;
  const xLimit = Math.max(
    xRef * 1.32,
    (containerWidth * 0.5 + cardWidth * 0.95) * 0.85
  );

  const steps = 160;
  const dx = xLimit / steps;
  const k = deltaZ / (xRef * xRef);

  const halfSamples: ArcSample[] = [{ s: 0, x: 0, z: z0, angleDeg: 0 }];
  let accS = 0;

  for (let i = 1; i <= steps; i++) {
    const xPrev = (i - 1) * dx;
    const xCurr = i * dx;
    const xMid = (xPrev + xCurr) * 0.5;
    const slopeMid = 2 * k * xMid;
    accS += dx * Math.sqrt(1 + slopeMid * slopeMid);

    const slopeCurr = 2 * k * xCurr;
    const angleDeg = -(Math.atan(slopeCurr) * 180) / Math.PI;
    halfSamples.push({
      s: accS,
      x: xCurr,
      z: z0 + k * xCurr * xCurr,
      angleDeg,
    });
  }

  const samples: ArcSample[] = [];
  for (let i = halfSamples.length - 1; i >= 1; i--) {
    const pt = halfSamples[i];
    samples.push({
      s: -pt.s,
      x: -pt.x,
      z: pt.z,
      angleDeg: -pt.angleDeg,
    });
  }
  samples.push(...halfSamples);

  return {
    isFlat: false,
    cardWidth,
    slotArc,
    speedPxPerSec,
    samples,
    sMax: accS,
  };
}

function sampleParabola(samples: ArcSample[], s: number): ArcSample {
  let lo = 0;
  let hi = samples.length - 1;
  if (s <= samples[0].s) return samples[0];
  if (s >= samples[hi].s) return samples[hi];

  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s <= s) lo = mid;
    else hi = mid;
  }

  const a = samples[lo];
  const b = samples[hi];
  const span = b.s - a.s || 1;
  const t = (s - a.s) / span;

  return {
    s,
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    angleDeg: a.angleDeg + (b.angleDeg - a.angleDeg) * t,
  };
}

function wrapSigned(value: number, period: number): number {
  const half = period * 0.5;
  return ((((value + half) % period) + period) % period) - half;
}

const COPIES = Math.max(2, Math.ceil(16 / projects.length));
const TOTAL_SLOTS = COPIES * projects.length;

export default function Projects() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const configRef = useRef<TrackConfig | null>(null);

  const offsetArcRef = useRef(0);
  const currentSpeedFactorRef = useRef(1);
  const hoveredSlotRef = useRef<number | null>(null);
  const anyHoverProgressRef = useRef(0);
  const hoverProgressRef = useRef<number[]>(new Array(TOTAL_SLOTS).fill(0));
  const tiltTargetRef = useRef<{ rx: number; ry: number }[]>(
    Array.from({ length: TOTAL_SLOTS }, () => ({ rx: 0, ry: 0 }))
  );
  const tiltCurrentRef = useRef<{ rx: number; ry: number }[]>(
    Array.from({ length: TOTAL_SLOTS }, () => ({ rx: 0, ry: 0 }))
  );

  const dragRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [videosBySlug, setVideosBySlug] = useState<Record<string, MediaAsset>>({});
  const [postersBySlug, setPostersBySlug] = useState<Record<string, MediaAsset>>({});
  const [activeRecording, setActiveRecording] = useState<{
    project: Project;
    video: MediaAsset;
  } | null>(null);
  const activeRecordingRef = useRef(false);
  activeRecordingRef.current = activeRecording !== null;

  const virtualCards = Array.from({ length: TOTAL_SLOTS }, (_, idx) => ({
    key: `proj-slot-${idx}`,
    projectIndex: idx % projects.length,
    slotIndex: idx,
  }));

  // Non-blocking lookup of uploaded screen recordings & posters from Vercel Blob Media API
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/media?graceful=1&limit=100", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { items?: MediaAsset[] } | null) => {
        if (!payload?.items) return;
        const nextVideos: Record<string, MediaAsset> = {};
        const nextPosters: Record<string, MediaAsset> = {};
        for (const asset of payload.items) {
          if (!asset.projectSlug) continue;
          if (asset.category === "video" && !nextVideos[asset.projectSlug]) {
            nextVideos[asset.projectSlug] = asset;
          } else if (asset.category === "image" && !nextPosters[asset.projectSlug]) {
            nextPosters[asset.projectSlug] = asset;
          }
        }
        setVideosBySlug(nextVideos);
        setPostersBySlug(nextPosters);
      })
      .catch(() => {
        // Gracefully fall back to generated preview banners when Blob is offline
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!activeRecording) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveRecording(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [activeRecording]);

  const applyCardTransforms = useCallback((dt = 0) => {
    const cfg = configRef.current;
    if (!cfg) return;

    const totalLoopArc = TOTAL_SLOTS * cfg.slotArc;
    const fadeZone = cfg.cardWidth * 0.85;
    const visibleLimit = cfg.sMax - cfg.cardWidth * 0.15;

    const anyTarget = hoveredSlotRef.current !== null ? 1 : 0;
    const anyEase = dt > 0 ? Math.min(1, dt * 8) : 1;
    anyHoverProgressRef.current +=
      (anyTarget - anyHoverProgressRef.current) * anyEase;

    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;

      const isSlotHovered = hoveredSlotRef.current === i;
      const hoverTarget = isSlotHovered ? 1 : 0;
      const hoverEase =
        dt > 0 ? Math.min(1, dt * (isSlotHovered ? 14 : 9)) : 1;
      hoverProgressRef.current[i] +=
        (hoverTarget - hoverProgressRef.current[i]) * hoverEase;
      const hp = hoverProgressRef.current[i];

      const tiltTarget = isSlotHovered
        ? tiltTargetRef.current[i]
        : { rx: 0, ry: 0 };
      const tiltEase = dt > 0 ? Math.min(1, dt * 12) : 1;
      tiltCurrentRef.current[i].rx +=
        (tiltTarget.rx - tiltCurrentRef.current[i].rx) * tiltEase;
      tiltCurrentRef.current[i].ry +=
        (tiltTarget.ry - tiltCurrentRef.current[i].ry) * tiltEase;

      const s = wrapSigned(i * cfg.slotArc - offsetArcRef.current, totalLoopArc);

      if (Math.abs(s) > cfg.sMax) {
        el.style.opacity = "0";
        el.style.visibility = "hidden";
        el.style.pointerEvents = "none";
        continue;
      }

      const pt = cfg.isFlat
        ? { s, x: s, z: 2, angleDeg: 0 }
        : sampleParabola(cfg.samples, s);

      const distFromEdge = visibleLimit - Math.abs(s);
      const baseOpacity =
        distFromEdge < fadeZone ? Math.max(0, distFromEdge / fadeZone) : 1;

      const dimFactor = 1 - 0.18 * anyHoverProgressRef.current * (1 - hp);
      const opacity = Math.min(
        1,
        Math.max(baseOpacity * dimFactor, hp * 0.96)
      );

      const liftY = -12 * hp;
      const popZ = pt.z + 38 * hp;
      const scale = 1 + 0.045 * hp;
      const rotY =
        pt.angleDeg * (1 - 0.35 * hp) + tiltCurrentRef.current[i].ry * hp;
      const rotX = tiltCurrentRef.current[i].rx * hp;

      el.style.width = `${cfg.cardWidth}px`;
      el.style.visibility = opacity <= 0.01 ? "hidden" : "visible";
      el.style.opacity = opacity.toFixed(3);
      el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      el.style.zIndex = String(Math.round(pt.z) + 500 + Math.round(hp * 500));
      el.style.transform = `translate3d(${pt.x.toFixed(2)}px, ${liftY.toFixed(
        2
      )}px, ${popZ.toFixed(2)}px) rotateY(${rotY.toFixed(
        2
      )}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateConfig = () => {
      configRef.current = buildTrackConfig(
        stage.clientWidth || window.innerWidth
      );
      applyCardTransforms(0);
    };

    updateConfig();
    const ro = new ResizeObserver(updateConfig);
    ro.observe(stage);

    const handleWindowBlur = () => {
      dragRef.current.active = false;
      if (hoveredSlotRef.current !== null) {
        tiltTargetRef.current[hoveredSlotRef.current] = { rx: 0, ry: 0 };
        hoveredSlotRef.current = null;
        setHoveredSlot(null);
      }
    };
    window.addEventListener("blur", handleWindowBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let isInView = false;

    const tick = (now: number) => {
      if (!isInView || document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const isPaused =
        dragRef.current.active ||
        hoveredSlotRef.current !== null ||
        activeRecordingRef.current;
      const targetSpeed = isPaused ? 0 : 1;
      const speedRate = isPaused ? 22 : 5;
      currentSpeedFactorRef.current +=
        (targetSpeed - currentSpeedFactorRef.current) *
        Math.min(1, dt * speedRate);

      if (currentSpeedFactorRef.current < 0.002 && isPaused) {
        currentSpeedFactorRef.current = 0;
      }

      const cfg = configRef.current;
      if (cfg && !dragRef.current.active) {
        offsetArcRef.current +=
          cfg.speedPxPerSec * currentSpeedFactorRef.current * dt;
      }

      applyCardTransforms(dt);
      rafId = requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (isInView && !document.hidden) {
        if (!rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
        syncLoop();
      },
      { rootMargin: "250px 0px", threshold: 0.01 }
    );
    io.observe(stage);

    const handleVisibility = () => syncLoop();
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleWindowBlur);
      ro.disconnect();
    };
  }, [applyCardTransforms]);

  const handleCardEnter = (slotIndex: number) => {
    hoveredSlotRef.current = slotIndex;
    setHoveredSlot(slotIndex);
  };

  const handleCardLeave = (slotIndex: number) => {
    tiltTargetRef.current[slotIndex] = { rx: 0, ry: 0 };
    if (hoveredSlotRef.current === slotIndex) {
      hoveredSlotRef.current = null;
      setHoveredSlot(null);
    }
  };

  const handleCardPointerMove = (
    slotIndex: number,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.pointerType === "touch") return;
    if (hoveredSlotRef.current !== slotIndex) {
      handleCardEnter(slotIndex);
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltTargetRef.current[slotIndex] = {
      rx: -ny * 8,
      ry: nx * 9,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    dragRef.current = { active: true, lastX: e.clientX };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    offsetArcRef.current -= dx;
    applyCardTransforms(0);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleStagePointerLeave = () => {
    dragRef.current.active = false;
    if (hoveredSlotRef.current !== null) {
      tiltTargetRef.current[hoveredSlotRef.current] = { rx: 0, ry: 0 };
      hoveredSlotRef.current = null;
      setHoveredSlot(null);
    }
  };

  return (
    <section
      className="below-fold-section py-24 bg-surface-container-lowest/60 relative z-10 overflow-x-clip"
      id="projects"
    >
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center text-center mb-10 sm:mb-14">
        <span className="text-xs font-bold tracking-[0.25em] text-tertiary font-label uppercase">
          Projects
        </span>
        <h2 className="text-3xl sm:text-4xl font-headline font-bold text-on-surface mt-1">
          Things I&apos;ve Built
        </h2>
        <p className="text-sm sm:text-base text-on-surface-variant max-w-lg mt-2">
          Production web apps, AI/ML engines, and hackathon builds.
        </p>
      </div>

      {/* Responsive Infinite Carousel Stage */}
      <div
        ref={stageRef}
        aria-roledescription="carousel"
        className="relative w-full h-[455px] sm:h-[565px] flex items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing"
        style={{
          perspective: "1250px",
          perspectiveOrigin: "50% 50%",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handleStagePointerLeave}
      >
        <div
          className="relative w-full h-full flex items-center justify-center pointer-events-none"
          style={{ transformStyle: "preserve-3d" }}
        >
          {virtualCards.map(({ key, projectIndex, slotIndex }) => {
            const project = projects[projectIndex];
            const videoAsset = videosBySlug[project.slug];
            const posterAsset = postersBySlug[project.slug];
            const isCardHovered = hoveredSlot === slotIndex;
            const hasLiveUrl = Boolean(project.liveUrl && project.liveUrl !== "#");

            return (
              <div
                key={key}
                ref={(el) => {
                  cardRefs.current[slotIndex] = el;
                }}
                data-card-slot={slotIndex}
                className="group/card absolute will-change-transform cursor-pointer"
                style={{
                  opacity: 0,
                  backfaceVisibility: "hidden",
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "touch") {
                    handleCardEnter(slotIndex);
                  }
                }}
                onPointerMove={(e) => handleCardPointerMove(slotIndex, e)}
                onPointerLeave={(e) => {
                  if (e.pointerType !== "touch") {
                    handleCardLeave(slotIndex);
                  }
                }}
              >
                <div
                  data-project-card
                  className={`rounded-2xl bg-surface p-4 sm:p-5 h-[396px] sm:h-[444px] flex flex-col overflow-hidden transition-[box-shadow] duration-300 ease-out ${
                    isCardHovered
                      ? "shadow-[0_20px_38px_rgba(99,102,241,0.16),10px_10px_20px_rgba(0,0,0,0.1),-8px_-8px_18px_rgba(255,255,255,0.85)]"
                      : "neu-raised"
                  }`}
                >
                  <div className="flex-1 min-h-0 flex flex-col">
                    {/* Banner */}
                    <div className="w-full h-32 sm:h-40 shrink-0 rounded-xl bg-surface-container overflow-hidden neu-raised flex items-center justify-center relative p-2.5 sm:p-3 transition-all duration-300 ease-out group-hover/card:shadow-[inset_3px_3px_7px_rgba(0,0,0,0.07),inset_-3px_-3px_7px_rgba(255,255,255,0.6)]">
                      <div className="relative z-10 w-full h-full transition-transform duration-500 ease-out group-hover/card:scale-[1.03]">
                        <ProjectBanner
                          posterAsset={posterAsset}
                          project={project}
                          videoAsset={videoAsset}
                          onPlayDemo={() =>
                            videoAsset &&
                            setActiveRecording({ project, video: videoAsset })
                          }
                        />
                      </div>
                    </div>

                    {/* Content */}
                    <h3 className="font-headline font-bold text-sm sm:text-lg text-on-surface mt-3.5 sm:mt-4 shrink-0 truncate transition-colors duration-300 group-hover/card:text-tertiary">
                      {project.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-on-surface-variant leading-relaxed mt-1.5 line-clamp-3 h-[54px] sm:h-[58px] shrink-0 transition-colors duration-300 group-hover/card:text-on-surface">
                      {project.description}
                    </p>

                    {/* Tags */}
                    <div className="flex flex-wrap content-start gap-1.5 mt-2.5 max-h-[54px] sm:max-h-[58px] overflow-hidden shrink-0">
                      {project.tags.map((tag, tagIdx) => (
                        <span
                          key={tag}
                          style={{ transitionDelay: `${tagIdx * 35}ms` }}
                          className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-surface-container text-on-surface text-[10px] sm:text-[11px] font-mono transition-all duration-300 ease-out group-hover/card:-translate-y-0.5 group-hover/card:bg-surface group-hover/card:text-tertiary group-hover/card:neu-raised"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Action Links */}
                  <div className="flex items-center gap-2.5 sm:gap-3 pt-3 mt-auto shrink-0">
                    {hasLiveUrl ? (
                      <a
                        className="flex-1 h-9 sm:h-10 neu-raised px-3 rounded-xl bg-surface text-tertiary font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-300 ease-out group-hover/card:bg-tertiary group-hover/card:text-on-tertiary hover:scale-[1.03] active:scale-[0.98]"
                        href={project.liveUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <span>Live Demo</span>
                        <MaterialIcon
                          name="open_in_new"
                          className="text-sm transition-transform duration-300 group-hover/card:translate-x-0.5"
                        />
                      </a>
                    ) : videoAsset ? (
                      <button
                        type="button"
                        suppressHydrationWarning
                        onClick={() =>
                          setActiveRecording({ project, video: videoAsset })
                        }
                        className="flex-1 h-9 sm:h-10 neu-raised px-3 rounded-xl bg-surface text-tertiary font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-300 ease-out group-hover/card:bg-tertiary group-hover/card:text-on-tertiary hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
                      >
                        <span>Watch Demo</span>
                        <MaterialIcon name="play_circle" className="text-sm" />
                      </button>
                    ) : (
                      <a
                        className="flex-1 h-9 sm:h-10 neu-raised px-3 rounded-xl bg-surface text-tertiary font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-300 ease-out group-hover/card:bg-tertiary group-hover/card:text-on-tertiary hover:scale-[1.03] active:scale-[0.98]"
                        href={project.sourceUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <span>Explore Repo</span>
                        <MaterialIcon
                          name="arrow_outward"
                          className="text-sm transition-transform duration-300 group-hover/card:translate-x-0.5"
                        />
                      </a>
                    )}

                    <a
                      className="h-9 w-9 sm:h-10 sm:w-10 neu-raised rounded-xl bg-surface text-on-surface-variant hover:text-tertiary hover:scale-105 transition-all duration-300 flex items-center justify-center shrink-0"
                      href={project.sourceUrl}
                      rel="noreferrer"
                      target="_blank"
                      title="View Source on GitHub"
                    >
                      <MaterialIcon name="code" className="text-sm" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* On-Demand Screen Recording Modal (portaled to body so backdrop sits above sticky header & floating dock) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeRecording && (
              <m.div
                aria-modal="true"
                role="dialog"
                aria-label={`${activeRecording.project.title} Screen Recording`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setActiveRecording(null)}
                className="fixed inset-0 z-[100] bg-on-surface/55 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
              >
                <m.div
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-3xl rounded-3xl neu-raised bg-surface p-4 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-tertiary font-semibold">
                        Project Walkthrough
                      </span>
                      <h3 className="text-lg sm:text-xl font-headline font-bold text-on-surface truncate">
                        {activeRecording.project.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      suppressHydrationWarning
                      aria-label="Close demo video"
                      onClick={() => setActiveRecording(null)}
                      className="w-9 h-9 rounded-full neu-raised bg-surface text-on-surface-variant hover:text-tertiary flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <MaterialIcon name="close" className="text-lg" />
                    </button>
                  </div>

                  <div className="rounded-2xl overflow-hidden bg-on-surface shadow-inner aspect-video">
                    <video
                      autoPlay
                      controls
                      playsInline
                      preload="metadata"
                      src={activeRecording.video.url}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 text-xs">
                    {activeRecording.project.liveUrl && (
                      <a
                        href={activeRecording.project.liveUrl}
                        rel="noreferrer"
                        target="_blank"
                        className="neu-raised px-4 py-2 rounded-xl bg-surface text-tertiary font-semibold hover:scale-[1.02] transition-transform inline-flex items-center gap-1.5"
                      >
                        <span>Open App</span>
                        <MaterialIcon name="open_in_new" className="text-sm" />
                      </a>
                    )}
                    <a
                      href={activeRecording.project.sourceUrl}
                      rel="noreferrer"
                      target="_blank"
                      className="neu-raised px-4 py-2 rounded-xl bg-surface text-on-surface font-semibold hover:text-tertiary transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>GitHub</span>
                      <MaterialIcon name="code" className="text-sm" />
                    </a>
                  </div>
                </m.div>
              </m.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
