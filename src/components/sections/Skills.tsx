"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  skillCategories,
  solarOrbits,
  type OrbitId,
  type SolarOrbit,
  type SolarPlanet,
} from "@/lib/data";
import { TechPlanetIcon } from "@/components/ui/TechPlanetIcon";
import MaterialIcon from "@/components/ui/MaterialIcon";

/* Deterministic background starfield speckles for the Silk clay observatory */
const STARFIELD = [
  { x: 8, y: 14, size: 2.5, delay: 0, dur: 3.4, color: "#7c3aed" },
  { x: 18, y: 28, size: 2, delay: 0.7, dur: 4.1, color: "#6366f1" },
  { x: 26, y: 12, size: 3, delay: 1.2, dur: 3.8, color: "#059669" },
  { x: 82, y: 15, size: 2.5, delay: 0.4, dur: 3.6, color: "#7c3aed" },
  { x: 91, y: 24, size: 2, delay: 1.5, dur: 4.2, color: "#6366f1" },
  { x: 74, y: 10, size: 3, delay: 0.9, dur: 3.2, color: "#6366f1" },
  { x: 11, y: 76, size: 2.5, delay: 1.1, dur: 3.9, color: "#059669" },
  { x: 22, y: 86, size: 2, delay: 0.3, dur: 4.4, color: "#7c3aed" },
  { x: 88, y: 74, size: 3, delay: 0.6, dur: 3.5, color: "#6366f1" },
  { x: 79, y: 85, size: 2, delay: 1.8, dur: 4.0, color: "#059669" },
  { x: 6, y: 48, size: 2, delay: 2.0, dur: 3.7, color: "#6366f1" },
  { x: 94, y: 52, size: 2.5, delay: 0.2, dur: 3.3, color: "#7c3aed" },
  { x: 15, y: 60, size: 1.8, delay: 1.4, dur: 4.5, color: "#8a8c9a" },
  { x: 86, y: 40, size: 1.8, delay: 0.8, dur: 4.3, color: "#8a8c9a" },
  { x: 34, y: 88, size: 2.2, delay: 1.6, dur: 3.6, color: "#6366f1" },
  { x: 65, y: 89, size: 2.2, delay: 0.5, dur: 3.9, color: "#7c3aed" },
];

interface OrbitRadii {
  sunSize: number;
  planetSize: number;
  diameters: Record<OrbitId, number>;
  canvasHeight: number;
}

function getOrbitMetrics(width: number): OrbitRadii {
  if (width < 380) {
    return {
      sunSize: 56,
      planetSize: 28,
      diameters: { inner: 102, middle: 162, outer: 224 },
      canvasHeight: 282,
    };
  }
  if (width < 480) {
    return {
      sunSize: 66,
      planetSize: 32,
      diameters: { inner: 120, middle: 192, outer: 266 },
      canvasHeight: 318,
    };
  }
  if (width < 768) {
    return {
      sunSize: 88,
      planetSize: 40,
      diameters: { inner: 154, middle: 248, outer: 342 },
      canvasHeight: 400,
    };
  }
  return {
    sunSize: 112,
    planetSize: 46,
    diameters: { inner: 192, middle: 312, outer: 436 },
    canvasHeight: 490,
  };
}

export default function Skills() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(800);
  const [isStageVisible, setIsStageVisible] = useState(false);
  const [hoveredPlanet, setHoveredPlanet] = useState<{
    orbit: SolarOrbit;
    planet: SolarPlanet;
  } | null>(null);
  const [activeOrbitId, setActiveOrbitId] = useState<OrbitId | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setStageWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);

    const io = new IntersectionObserver(
      (entries) => {
        setIsStageVisible(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const metrics = getOrbitMetrics(stageWidth);
  const focusedOrbitId = hoveredPlanet?.orbit.id ?? activeOrbitId;
  const focusedOrbit = solarOrbits.find((o) => o.id === focusedOrbitId) ?? null;
  const isCompact = stageWidth < 480;

  return (
    <section
      className="below-fold-section py-24 px-4 sm:px-6 lg:px-12 relative z-10"
      id="skills"
    >
      <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Section Header */}
        <span className="text-xs font-bold tracking-[0.25em] text-tertiary font-label uppercase">
          Tech Stack
        </span>
        <h2 className="text-3xl sm:text-4xl font-headline font-bold text-on-surface mt-1">
          My Skill Constellation
        </h2>
        <p className="text-sm sm:text-base text-on-surface-variant max-w-lg mt-2">
          A planetary tech solar system — 3 color-coded circular orbits revolving
          around a full-stack core sun.
        </p>

        {/* Planetary Solar System Card */}
        <div
          ref={stageRef}
          className={`mt-10 sm:mt-12 w-full max-w-4xl rounded-3xl neu-raised bg-surface relative overflow-hidden flex flex-col justify-between ${
            isStageVisible ? "" : "perf-paused-subtree"
          }`}
        >
          {/* Subtle Silk-compatible solar cosmic nebula glows */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 sm:w-96 sm:h-96 rounded-full transition-opacity duration-500"
              style={{
                background: focusedOrbit
                  ? `radial-gradient(circle, ${focusedOrbit.color}26 0%, ${focusedOrbit.color}00 70%)`
                  : "radial-gradient(circle, rgba(124, 58, 237, 0.14) 0%, rgba(124, 58, 237, 0) 70%)",
              }}
            />
            {STARFIELD.map((star, idx) => (
              <span
                key={idx}
                className="star-twinkle absolute rounded-full"
                style={
                  {
                    left: `${star.x}%`,
                    top: `${star.y}%`,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    backgroundColor: star.color,
                    "--twinkle-dur": `${star.dur}s`,
                    "--twinkle-delay": `${star.delay}s`,
                  } as CSSProperties
                }
              />
            ))}
          </div>

          {/* Top Telemetry / Active Planet Readout Bar */}
          <div className="relative z-30 pt-4 px-4 min-h-[48px] flex items-center justify-center pointer-events-none">
            <AnimatePresence mode="wait">
              {hoveredPlanet ? (
                <m.div
                  key={hoveredPlanet.planet.id}
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="neu-raised bg-surface px-4 py-1.5 rounded-full flex items-center gap-2 text-xs"
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: hoveredPlanet.orbit.color,
                      boxShadow: `0 0 8px ${hoveredPlanet.orbit.color}`,
                    }}
                  />
                  <span
                    className="font-semibold font-label"
                    style={{ color: hoveredPlanet.orbit.color }}
                  >
                    {hoveredPlanet.planet.title}
                  </span>
                  <span className="text-outline">•</span>
                  <span className="text-on-surface-variant font-mono text-[11px]">
                    {hoveredPlanet.planet.role}
                  </span>
                </m.div>
              ) : focusedOrbit ? (
                <m.div
                  key={focusedOrbit.id}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="neu-raised bg-surface px-4 py-1.5 rounded-full flex items-center gap-2 text-xs"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: focusedOrbit.color }}
                  />
                  <span
                    className="font-semibold font-label"
                    style={{ color: focusedOrbit.color }}
                  >
                    {focusedOrbit.name}
                  </span>
                  <span className="text-outline">•</span>
                  <span className="text-on-surface-variant text-[11px]">
                    {focusedOrbit.themeLabel}
                  </span>
                </m.div>
              ) : (
                <m.div
                  key="idle-telemetry"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.75 }}
                  exit={{ opacity: 0 }}
                  className="px-3.5 py-1 rounded-full bg-surface shadow-inner text-[10px] sm:text-[11px] font-mono text-on-surface-variant tracking-wider uppercase"
                >
                  Hover any planet to link beam
                </m.div>
              )}
            </AnimatePresence>
          </div>

          {/* Orbital Sky Stage */}
          <div
            className="relative w-full flex items-center justify-center"
            style={{ height: `${metrics.canvasHeight}px` }}
          >
            {/* 3 Color-Coded Circular Orbits */}
            {solarOrbits.map((orbit) => {
              const diameter = metrics.diameters[orbit.id];
              const radius = diameter / 2;
              const isOrbitActive = focusedOrbitId === orbit.id;
              const isDimmed =
                focusedOrbitId !== null && focusedOrbitId !== orbit.id;
              const isClockwise = orbit.direction === 1;

              return (
                <div
                  key={orbit.id}
                  className={`absolute rounded-full pointer-events-none transition-[border-color,box-shadow,opacity] duration-300 ${
                    isClockwise ? "orbit-spin-cw" : "orbit-spin-ccw"
                  }`}
                  style={
                    {
                      width: `${diameter}px`,
                      height: `${diameter}px`,
                      "--orbit-dur": `${orbit.durationSec}s`,
                      borderWidth: isOrbitActive ? "1.75px" : "1.25px",
                      borderStyle: isOrbitActive ? "solid" : "dashed",
                      borderColor: isOrbitActive
                        ? orbit.color
                        : `${orbit.color}48`,
                      boxShadow: isOrbitActive
                        ? `0 0 18px ${orbit.color}28, inset 0 0 14px ${orbit.color}18`
                        : "none",
                      opacity: isDimmed ? 0.45 : 1,
                      zIndex: isOrbitActive ? 15 : 10,
                    } as CSSProperties
                  }
                >
                  {orbit.planets.map((planet) => {
                    const isPlanetHovered = hoveredPlanet?.planet.id === planet.id;

                    return (
                      <div
                        key={planet.id}
                        className="absolute top-1/2 left-1/2 w-0 h-0 pointer-events-none"
                        style={{ transform: `rotate(${planet.angleDeg}deg)` }}
                      >
                        {/* Radial Energy Beam connecting Planet straight to <MERN/> Sun */}
                        <div
                          className="absolute left-0 -translate-x-1/2 bottom-0 origin-bottom transition-all duration-300 pointer-events-none"
                          style={{
                            width: isPlanetHovered ? "2.5px" : "1.5px",
                            height: `${radius}px`,
                            opacity: isPlanetHovered
                              ? 0.95
                              : isOrbitActive
                                ? 0.32
                                : 0,
                            transform: `scaleY(${isPlanetHovered || isOrbitActive ? 1 : 0.15})`,
                            background: `linear-gradient(to top, ${orbit.color}66, ${orbit.color})`,
                            boxShadow: isPlanetHovered
                              ? `0 0 12px ${orbit.color}`
                              : "none",
                          }}
                        >
                          {/* Traveling energy bead along the beam on hover */}
                          {isPlanetHovered && (
                            <m.span
                              className="absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full"
                              style={{
                                backgroundColor: orbit.color,
                                boxShadow: `0 0 8px ${orbit.color}`,
                              }}
                              animate={{ bottom: ["100%", "15%"] }}
                              transition={{
                                duration: 0.85,
                                repeat: Infinity,
                                ease: "easeInOut",
                              }}
                            />
                          )}
                        </div>

                        {/* Planet Anchor on exact Orbit Circumference */}
                        <div
                          className="absolute left-0 top-0"
                          style={{
                            transform: `translate(-50%, calc(-50% - ${radius}px))`,
                          }}
                        >
                          {/* Cancel static spoke angle */}
                          <div
                            style={{
                              transform: `rotate(${-planet.angleDeg}deg)`,
                            }}
                          >
                            {/* Counter-rotate smoothly against orbit spin so label stays 100% upright */}
                            <div
                              className={
                                isClockwise ? "orbit-spin-ccw" : "orbit-spin-cw"
                              }
                              style={
                                {
                                  "--orbit-dur": `${orbit.durationSec}s`,
                                } as CSSProperties
                              }
                            >
                              <button
                                type="button"
                                suppressHydrationWarning
                                aria-label={`${planet.title} — ${planet.role}`}
                                onMouseEnter={() =>
                                  setHoveredPlanet({ orbit, planet })
                                }
                                onMouseLeave={() => setHoveredPlanet(null)}
                                onFocus={() =>
                                  setHoveredPlanet({ orbit, planet })
                                }
                                onBlur={() => setHoveredPlanet(null)}
                                onClick={() =>
                                  setHoveredPlanet((prev) =>
                                    prev?.planet.id === planet.id
                                      ? null
                                      : { orbit, planet }
                                  )
                                }
                                className="relative rounded-full bg-surface flex items-center justify-center pointer-events-auto cursor-pointer transition-all duration-300 group"
                                style={{
                                  width: `${metrics.planetSize}px`,
                                  height: `${metrics.planetSize}px`,
                                  transform: isPlanetHovered
                                    ? "scale(1.22)"
                                    : isOrbitActive
                                      ? "scale(1.08)"
                                      : "scale(1)",
                                  boxShadow: isPlanetHovered
                                    ? `0 0 20px ${orbit.color}66, 6px 6px 12px rgba(0,0,0,0.1), -6px -6px 12px rgba(255,255,255,0.75)`
                                    : isOrbitActive
                                      ? `0 0 12px ${orbit.color}38, 6px 6px 12px rgba(0,0,0,0.08), -6px -6px 12px rgba(255,255,255,0.6)`
                                      : "6px 6px 12px rgba(0,0,0,0.08), -6px -6px 12px rgba(255,255,255,0.6)",
                                }}
                              >
                                <TechPlanetIcon
                                  id={planet.id}
                                  className={
                                    isCompact
                                      ? "w-4 h-4"
                                      : "w-5 h-5 sm:w-[22px] sm:h-[22px]"
                                  }
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Center <MERN/> Core Sun */}
            <div className="relative z-20 flex items-center justify-center">
              {/* Pulsing Solar Corona Aura */}
              <div
                className="corona-pulse absolute rounded-full pointer-events-none"
                style={{
                  width: `${metrics.sunSize + (isCompact ? 34 : 52)}px`,
                  height: `${metrics.sunSize + (isCompact ? 34 : 52)}px`,
                  background: focusedOrbit
                    ? `radial-gradient(circle, ${focusedOrbit.color}35 0%, ${focusedOrbit.color}00 70%)`
                    : "radial-gradient(circle, rgba(124, 58, 237, 0.22) 0%, rgba(124, 58, 237, 0) 70%)",
                }}
              />

              {/* Center Sun Orb */}
              <div
                className="rounded-full neu-raised-fab bg-surface flex flex-col items-center justify-center relative transition-transform duration-300 hover:scale-110 cursor-default"
                style={{
                  width: `${metrics.sunSize}px`,
                  height: `${metrics.sunSize}px`,
                  boxShadow: focusedOrbit
                    ? `0 0 26px ${focusedOrbit.color}44, 6px 6px 14px rgba(0,0,0,0.1), -6px -6px 14px rgba(255,255,255,0.8)`
                    : undefined,
                }}
              >
                <span
                  className={`font-headline font-bold tracking-tight transition-colors duration-300 ${
                    isCompact ? "text-xs" : "text-base md:text-xl"
                  }`}
                  style={{
                    color: focusedOrbit?.color ?? "var(--color-tertiary)",
                  }}
                >
                  &lt;MERN/&gt;
                </span>
                <span
                  className={`font-mono tracking-widest text-on-surface-variant uppercase font-medium ${
                    isCompact ? "text-[7px]" : "text-[8px] md:text-[9px]"
                  }`}
                >
                  Core Sun
                </span>
              </div>
            </div>
          </div>

          {/* Orbit Legend Pills (interactive — highlights matching ring) */}
          <div className="relative z-30 px-4 pb-5 pt-1 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {[...solarOrbits].reverse().map((orbit) => {
              const isSelected = activeOrbitId === orbit.id;
              return (
                <button
                  key={orbit.id}
                  type="button"
                  suppressHydrationWarning
                  onMouseEnter={() => setActiveOrbitId(orbit.id)}
                  onMouseLeave={() => setActiveOrbitId(null)}
                  onClick={() =>
                    setActiveOrbitId((prev) =>
                      prev === orbit.id ? null : orbit.id
                    )
                  }
                  className={`px-3 py-1 rounded-full text-[11px] font-label font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-surface shadow-inner text-on-surface font-semibold"
                      : "bg-surface neu-raised text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: orbit.color,
                      boxShadow: isSelected ? `0 0 8px ${orbit.color}` : "none",
                    }}
                  />
                  <span>{orbit.themeLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skill Categories Grid (synced on hover with the matching solar orbit above) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-10 text-left">
          {skillCategories.map((cat) => {
            const isMatchingOrbit = focusedOrbitId === cat.orbitId;
            return (
              <m.div
                key={cat.title}
                className={`neu-raised p-5 sm:p-6 rounded-2xl bg-surface flex flex-col space-y-4 transition-all duration-300 ${
                  isMatchingOrbit ? "-translate-y-1" : ""
                }`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4 }}
                onMouseEnter={() => setActiveOrbitId(cat.orbitId)}
                onMouseLeave={() => setActiveOrbitId(null)}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl neu-raised bg-surface flex items-center justify-center ${cat.iconColor}`}
                  >
                    <MaterialIcon name={cat.icon} className="text-2xl" />
                  </div>
                  <div>
                    <h4 className="font-headline font-semibold text-on-surface text-base">
                      {cat.title}
                    </h4>
                    <span className="text-xs text-on-surface-variant">
                      {cat.subtitle}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {cat.skills.map((s) => (
                    <span
                      key={s.name}
                      className={`neu-raised px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-surface ${
                        s.highlight ? cat.iconColor : "text-on-surface"
                      }`}
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </m.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
