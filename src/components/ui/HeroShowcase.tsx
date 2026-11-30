"use client";

import { useEffect, useRef, useState } from "react";

type CanvasMode = "globe" | "wave" | "torus";

const MODE_SEQUENCE: CanvasMode[] = ["globe", "wave", "torus"];
const SHAPE_HOLD_SECONDS = 5.5;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  ox: number;
  oy: number;
  oz: number;
  color: string;
  glowColor: string;
  baseSize: number;
  isAccent: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

const GRID_SIDE = 16;
const PARTICLE_COUNT = GRID_SIDE * GRID_SIDE; // 256 vertices
const GLOBE_RADIUS = 148;

const PALETTE = [
  { fill: "#4f46e5", glow: "rgba(79, 70, 229, 0.45)" }, // Electric Indigo
  { fill: "#7c3aed", glow: "rgba(124, 58, 237, 0.45)" }, // Vivid Violet
  { fill: "#6366f1", glow: "rgba(99, 102, 241, 0.4)" }, // Silk Primary
  { fill: "#0284c7", glow: "rgba(2, 132, 199, 0.4)" }, // Crisp Cyan
  { fill: "#059669", glow: "rgba(5, 150, 105, 0.45)" }, // Emerald Accent
];

function computeGlobePositions(count: number): Vec3[] {
  const pts: Vec3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push({
      x: Math.cos(theta) * radiusAtY * GLOBE_RADIUS,
      y: y * GLOBE_RADIUS,
      z: Math.sin(theta) * radiusAtY * GLOBE_RADIUS,
    });
  }
  return pts;
}

function computeGlobeEdges(globePts: Vec3[]): [number, number][] {
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  const maxDistSq = (GLOBE_RADIUS * 0.44) ** 2;

  for (let i = 0; i < globePts.length; i++) {
    const a = globePts[i];
    const neighbors: { j: number; dSq: number }[] = [];
    for (let j = 0; j < globePts.length; j++) {
      if (i === j) continue;
      const b = globePts[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < maxDistSq) {
        neighbors.push({ j, dSq });
      }
    }
    neighbors.sort((p, q) => p.dSq - q.dSq);
    for (const n of neighbors.slice(0, 3)) {
      const lo = Math.min(i, n.j);
      const hi = Math.max(i, n.j);
      const key = `${lo}-${hi}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([lo, hi]);
      }
    }
  }
  return edges;
}

function computeGridEdges(): [number, number][] {
  const edges: [number, number][] = [];
  for (let r = 0; r < GRID_SIDE; r++) {
    for (let c = 0; c < GRID_SIDE; c++) {
      const idx = r * GRID_SIDE + c;
      if (c + 1 < GRID_SIDE) edges.push([idx, idx + 1]);
      if (r + 1 < GRID_SIDE) edges.push([idx, idx + GRID_SIDE]);
    }
  }
  return edges;
}

function computeTorusEdges(): [number, number][] {
  const edges: [number, number][] = [];
  for (let r = 0; r < GRID_SIDE; r++) {
    for (let c = 0; c < GRID_SIDE; c++) {
      const idx = r * GRID_SIDE + c;
      const nextC = r * GRID_SIDE + ((c + 1) % GRID_SIDE);
      const nextR = ((r + 1) % GRID_SIDE) * GRID_SIDE + c;
      edges.push([idx, nextC]);
      edges.push([idx, nextR]);
    }
  }
  return edges;
}

export default function HeroShowcase() {
  const [hasInteracted, setHasInteracted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<CanvasMode>("globe");

  // Mutable interaction state inside animation loop cleanly without re-creating RAF
  const pointerRef = useRef({
    x: 0,
    y: 0,
    active: false,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const shockwavesRef = useRef<Shockwave[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth || 420;
    let height = container.clientHeight || 420;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth || 420;
      height = container.clientHeight || 420;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const globePositions = computeGlobePositions(PARTICLE_COUNT);
    const globeEdges = computeGlobeEdges(globePositions);
    const gridEdges = computeGridEdges();
    const torusEdges = computeTorusEdges();

    const particles: Particle[] = globePositions.map((pos, i) => {
      const swatch = PALETTE[i % PALETTE.length];
      const isAccent = i % 11 === 0;
      return {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        ox: 0,
        oy: 0,
        oz: 0,
        color: swatch.fill,
        glowColor: swatch.glow,
        baseSize: isAccent ? 3.5 : 2.1,
        isAccent,
      };
    });

    // Ambient outer floating micro-particles
    const dust = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2,
      radius: 156 + (i % 7) * 6,
      yOffset: ((i * 37) % 210) - 105,
      speed: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 5) * 0.05),
      size: 1.3 + (i % 3) * 0.6,
      color: PALETTE[i % PALETTE.length].fill,
    }));

    let rotX = 0.28;
    let rotY = 0;
    let velX = 0;
    let velY = 0.0055;
    let time = 0;
    let modeIndex = 0;
    let modeElapsed = 0;
    let rafId = 0;
    let isInView = true;

    // Preallocate projection & z-order buffers once to avoid 15k+ allocations/sec
    const projected = particles.map((p, index) => ({
      px: 0,
      py: 0,
      z: 0,
      scale: 1,
      energy: 0,
      p,
      index,
    }));
    const sortedIndices = Array.from({ length: PARTICLE_COUNT }, (_, i) => i);

    const getTargetPosition = (i: number, t: number): Vec3 => {
      const activeMode = modeRef.current;
      if (activeMode === "globe") {
        const g = globePositions[i];
        const pulse = 1 + Math.sin(t * 2.1 + i * 0.14) * 0.03;
        return { x: g.x * pulse, y: g.y * pulse, z: g.z * pulse };
      }

      const row = Math.floor(i / GRID_SIDE);
      const col = i % GRID_SIDE;
      const u = col / (GRID_SIDE - 1);
      const v = row / (GRID_SIDE - 1);

      if (activeMode === "wave") {
        const span = 265;
        const px = (u - 0.5) * span;
        const pz = (v - 0.5) * span;
        const py =
          Math.sin(u * Math.PI * 3 + t * 2.4) * 30 +
          Math.cos(v * Math.PI * 2.5 + t * 1.9) * 22;
        return { x: px, y: py, z: pz };
      }

      // Closed-seam Parametric Torus Knot / Twisted Ribbed Torus
      const theta = (col / GRID_SIDE) * Math.PI * 2;
      const phi = (row / GRID_SIDE) * Math.PI * 2;
      const majorR = 112;
      const minorR = 46 + Math.sin(theta * 3 + t * 1.8) * 11;
      const cx = (majorR + minorR * Math.cos(phi)) * Math.cos(theta);
      const cy = minorR * Math.sin(phi) + Math.sin(theta * 2) * 20;
      const cz = (majorR + minorR * Math.cos(phi)) * Math.sin(theta);
      return { x: cx, y: cy, z: cz };
    };

    const render = () => {
      time += 0.016;
      const centerX = width / 2;
      const centerY = width < 640 ? height * 0.45 : height / 2;
      const responsiveScale = Math.min(width, height) / 385;
      const fov = 520 * responsiveScale;

      // Cycle shape automatically every SHAPE_HOLD_SECONDS when not dragging
      if (!pointerRef.current.dragging) {
        modeElapsed += 0.016;
        if (modeElapsed >= SHAPE_HOLD_SECONDS) {
          modeElapsed = 0;
          modeIndex = (modeIndex + 1) % MODE_SEQUENCE.length;
          modeRef.current = MODE_SEQUENCE[modeIndex];
          shockwavesRef.current.push({
            x: centerX,
            y: centerY,
            radius: 10,
            alpha: 0.72,
          });
        }
      }

      // Clear full physical pixel buffer so fractional DPI scaling never leaves bottom edge artifacts
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Soft glowing inner Silk energy aura behind 3D mesh
      const auraGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        12 * responsiveScale,
        centerX,
        centerY,
        180 * responsiveScale
      );
      auraGrad.addColorStop(0, "rgba(124, 58, 237, 0.16)");
      auraGrad.addColorStop(0.45, "rgba(99, 102, 241, 0.09)");
      auraGrad.addColorStop(1, "rgba(232, 234, 240, 0)");
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 185 * responsiveScale, 0, Math.PI * 2);
      ctx.fill();

      // Update angular rotation & inertia
      const pointer = pointerRef.current;
      if (!pointer.dragging) {
        rotY += velY;
        rotX += velX;
        const baseVelY = modeRef.current === "wave" ? 0.0025 : 0.0052;
        velY += (baseVelY - velY) * 0.035;
        velX *= 0.94;
        const baseTiltX = modeRef.current === "wave" ? 0.48 : 0.25;
        rotX += (baseTiltX - rotX) * 0.025;
      }

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Update particles toward target geometry + pointer magnet + shockwaves
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        const target = getTargetPosition(i, time);

        p.x += (target.x - p.x) * 0.065;
        p.y += (target.y - p.y) * 0.065;
        p.z += (target.z - p.z) * 0.065;

        const sx = p.x * responsiveScale;
        const sy = p.y * responsiveScale;
        const sz = p.z * responsiveScale;

        // 3D rotation around Y then X
        const x1 = sx * cosY - sz * sinY;
        const z1 = sx * sinY + sz * cosY;
        const y2 = sy * cosX - z1 * sinX;
        const z2 = sy * sinX + z1 * cosX;

        const baseScale = fov / (fov + z2 + 40);
        const rawPx = centerX + x1 * baseScale;
        const rawPy = centerY + y2 * baseScale;

        let targetOx = 0;
        let targetOy = 0;
        let targetOz = 0;
        let energy = 0;

        // Cursor magnetic deflection
        if (pointer.active) {
          const dx = rawPx - pointer.x;
          const dy = rawPy - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const influenceR = 115 * responsiveScale;
          if (dist < influenceR && dist > 0.1) {
            const force = (1 - dist / influenceR) ** 1.6;
            targetOx = (dx / dist) * force * 24;
            targetOy = (dy / dist) * force * 24;
            targetOz = -force * 36;
            energy = force;
          }
        }

        // Expanding click shockwave energy
        for (const sw of shockwavesRef.current) {
          const dx = rawPx - sw.x;
          const dy = rawPy - sw.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const ringDelta = Math.abs(dist - sw.radius);
          if (ringDelta < 45) {
            const waveForce = (1 - ringDelta / 45) * sw.alpha;
            targetOz -= waveForce * 42;
            energy = Math.min(1, energy + waveForce * 1.1);
          }
        }

        p.ox += (targetOx - p.ox) * 0.18;
        p.oy += (targetOy - p.oy) * 0.18;
        p.oz += (targetOz - p.oz) * 0.18;

        const finalZ = z2 + p.oz;
        const finalScale = fov / (fov + finalZ + 40);

        const slot = projected[i];
        slot.px = centerX + (x1 + p.ox) * finalScale;
        slot.py = centerY + (y2 + p.oy) * finalScale;
        slot.z = finalZ;
        slot.scale = finalScale;
        slot.energy = energy;
      }

      // Advance shockwaves
      for (const sw of shockwavesRef.current) {
        sw.radius += 7.5;
        sw.alpha *= 0.94;
      }
      shockwavesRef.current = shockwavesRef.current.filter(
        (sw) => sw.alpha > 0.03
      );

      // Draw tilted 3D orbital energy rings in Globe / Torus modes
      if (modeRef.current !== "wave") {
        const rings = [
          { rx: 156 * responsiveScale, tiltZ: 0.42, tiltX: 1.05, speed: 0.9, color: "rgba(99, 102, 241, 0.28)", comet: "#6366f1" },
          { rx: 168 * responsiveScale, tiltZ: -0.48, tiltX: 1.15, speed: -0.7, color: "rgba(124, 58, 237, 0.24)", comet: "#7c3aed" },
        ];

        for (const ring of rings) {
          ctx.save();
          ctx.translate(centerX, centerY);
          ctx.rotate(ring.tiltZ);
          ctx.scale(1, Math.cos(ring.tiltX));
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, ring.rx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Orbiting comet dot on ring
          const cometA = time * ring.speed;
          const cx = Math.cos(cometA) * ring.rx;
          const cy = Math.sin(cometA) * ring.rx;
          ctx.fillStyle = ring.comet;
          ctx.beginPath();
          ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw wireframe edges with depth-aware luminance & shockwave glow
      const activeEdges =
        modeRef.current === "globe"
          ? globeEdges
          : modeRef.current === "wave"
          ? gridEdges
          : torusEdges;

      for (const [idxA, idxB] of activeEdges) {
        const a = projected[idxA];
        const b = projected[idxB];
        const avgZ = (a.z + b.z) * 0.5;
        const depthNorm = Math.max(
          0,
          Math.min(1, 1 - (avgZ + 140 * responsiveScale) / (280 * responsiveScale))
        );
        const boost = Math.max(a.energy, b.energy);
        const alpha = 0.08 + depthNorm * 0.28 + boost * 0.52;

        ctx.strokeStyle =
          boost > 0.2
            ? `rgba(124, 58, 237, ${Math.min(0.95, alpha)})`
            : `rgba(99, 102, 241, ${alpha})`;
        ctx.lineWidth = 0.7 + depthNorm * 0.9 + boost * 1.4;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }

      // Draw interactive magnetic tether beams to nearest nodes under cursor
      if (pointer.active) {
        const near = projected
          .map((pt) => ({
            pt,
            d: Math.hypot(pt.px - pointer.x, pt.py - pointer.y),
          }))
          .filter((item) => item.d < 120 * responsiveScale)
          .sort((u, v) => u.d - v.d)
          .slice(0, 7);

        for (const item of near) {
          const beamAlpha = (1 - item.d / (120 * responsiveScale)) * 0.55;
          ctx.strokeStyle = `rgba(124, 58, 237, ${beamAlpha})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(item.pt.px, item.pt.py);
          ctx.stroke();
        }
      }

      // Draw outer slow-spiraling ambient particles
      for (const d of dust) {
        const ang = d.angle + time * d.speed;
        const rx = Math.cos(ang) * d.radius * responsiveScale;
        const rz = Math.sin(ang) * d.radius * responsiveScale;
        const s = fov / (fov + rz + 40);
        const dx = centerX + rx * s;
        const dy = centerY + d.yOffset * responsiveScale * s;
        const alpha = Math.max(0.15, Math.min(0.6, s * 0.55 - rz * 0.001));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(dx, dy, d.size * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw click ripple rings
      for (const sw of shockwavesRef.current) {
        ctx.strokeStyle = `rgba(124, 58, 237, ${sw.alpha * 0.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Depth-sort 3D nodes back-to-front before drawing (in-place index sort)
      sortedIndices.sort((a, b) => projected[b].z - projected[a].z);
      for (const idx of sortedIndices) {
        const pt = projected[idx];
        const depthNorm = Math.max(
          0.15,
          Math.min(
            1,
            1 - (pt.z + 140 * responsiveScale) / (280 * responsiveScale)
          )
        );
        const nodeR =
          (pt.p.baseSize + pt.energy * 2.1) * pt.scale * (0.75 + depthNorm * 0.4);

        if (pt.p.isAccent || pt.energy > 0.25) {
          ctx.fillStyle = pt.p.glowColor;
          ctx.globalAlpha = Math.min(0.95, 0.25 + pt.energy * 0.65);
          ctx.beginPath();
          ctx.arc(pt.px, pt.py, nodeR * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = Math.min(1, 0.25 + depthNorm * 0.75);
        ctx.fillStyle = pt.p.color;
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, nodeR, 0, Math.PI * 2);
        ctx.fill();

        // Specular core dot for foreground nodes
        if (depthNorm > 0.65) {
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(pt.px - nodeR * 0.25, pt.py - nodeR * 0.25, nodeR * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (isInView && !document.hidden) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const syncLoop = () => {
      if (isInView && !document.hidden) {
        if (!rafId) rafId = window.requestAnimationFrame(render);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
        syncLoop();
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    io.observe(container);

    const handleVisibility = () => syncLoop();
    document.addEventListener("visibilitychange", handleVisibility);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      pointerRef.current.x = px;
      pointerRef.current.y = py;
      pointerRef.current.active = true;

      if (pointerRef.current.dragging) {
        const dx = px - pointerRef.current.lastX;
        const dy = py - pointerRef.current.lastY;
        rotY += dx * 0.008;
        rotX += dy * 0.008;
        velY = dx * 0.006;
        velX = dy * 0.006;
        pointerRef.current.lastX = px;
        pointerRef.current.lastY = py;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      setHasInteracted(true);
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      pointerRef.current.dragging = true;
      pointerRef.current.lastX = px;
      pointerRef.current.lastY = py;
      shockwavesRef.current.push({ x: px, y: py, radius: 6, alpha: 0.95 });
    };

    const handlePointerUp = () => {
      pointerRef.current.dragging = false;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.dragging = false;
    };

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointerleave", handlePointerLeave);

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      ro.disconnect();
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <div className="w-full select-none">
      {/* Full-Scale Borderless Interactive 3D Canvas */}
      <div
        ref={containerRef}
        className="relative w-full h-[260px] sm:h-[420px] lg:h-[530px] xl:h-[570px] flex items-center justify-center touch-pan-y"
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive 3D developer topology visualization"
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />

        {/* Subtle colored interactive affordance pill */}
        <div
          className={`pointer-events-none absolute bottom-1 sm:bottom-3 right-2 sm:right-4 px-3.5 py-1.5 rounded-full bg-surface/90 backdrop-blur-sm neu-raised text-[11px] font-label font-semibold flex items-center gap-1.5 transition-opacity duration-500 ${
            hasInteracted ? "opacity-75" : "opacity-100"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-tertiary shrink-0" />
          <span className="bg-gradient-to-r from-primary via-tertiary to-[#5b21b6] bg-clip-text text-transparent">
            Hover • Drag to Spin • Click to Pulse
          </span>
        </div>
      </div>
    </div>
  );
}
