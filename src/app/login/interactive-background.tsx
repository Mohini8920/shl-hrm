"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  label?: string;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

const SHL_GRAPH_WORDS = [
  "LEARN",
  "BUILD",
  "LEAD",
  "LAUNCH",
  "THE ASCENT",
  "BEYOND THE SYLLABUS",
  "A MOVEMENT",
  "40,000+ STUDENTS",
  "100+ COLLABORATIONS",
  "75+ INSTITUTIONS",
  "POLICY & MUNS",
  "INNOVATION LABS",
  "GLOBAL SUMMITS",
  "DELHI · DUBAI",
  "BIRMINGHAM · CAMBRIDGE",
  "SOCIAL HOUSE LEARNING",
];

const PALETTE = [
  "#514ed5", // SHL Indigo
  "#27875c", // Emerald
  "#3976c5", // Royal Blue
  "#6d6ae8", // Soft Violet
];

export function InteractiveBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: Ripple[] = [];

    const isMobile = width < 768;
    const wordLabels = isMobile ? SHL_GRAPH_WORDS.slice(0, 9) : SHL_GRAPH_WORDS;
    const totalParticles = isMobile ? 26 : 54;
    const linkDistance = isMobile ? 130 : 175;
    const pointerRadius = isMobile ? 130 : 185;

    const particles: Particle[] = Array.from({ length: totalParticles }, (_, idx) => {
      const label = idx < wordLabels.length ? wordLabels[idx] : undefined;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (label ? 0.45 : 0.65),
        vy: (Math.random() - 0.5) * (label ? 0.45 : 0.65),
        radius: label ? 4 : Math.random() * 2.2 + 1.6,
        color: PALETTE[idx % PALETTE.length],
        label,
      };
    });

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const updatePointer = (clientX: number, clientY: number) => {
      pointer.x = clientX;
      pointer.y = clientY;
      pointer.active = true;

      if (spotlightRef.current) {
        spotlightRef.current.style.transform = `translate3d(${clientX - 260}px, ${clientY - 260}px, 0)`;
        spotlightRef.current.style.opacity = "1";
      }
    };

    const handleMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY);

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = "0";
      }
    };

    const handleClickOrTap = (e: MouseEvent) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        maxRadius: isMobile ? 170 : 250,
        alpha: 0.45,
      });

      for (const p of particles) {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 190) {
          const force = (190 - dist) / 190;
          p.vx += (dx / dist) * force * 2.2;
          p.vy += (dy / dist) * force * 2.2;
        }
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("mouseleave", handlePointerLeave);
    window.addEventListener("click", handleClickOrTap, { passive: true });

    const drawPill = (
      text: string,
      x: number,
      y: number,
      color: string,
      highlight: number
    ) => {
      ctx.font = "600 10px ui-sans-serif, system-ui, -apple-system, sans-serif";
      const textWidth = ctx.measureText(text).width;
      const padX = 9;
      const pillW = textWidth + padX * 2;
      const pillH = 20;
      const rx = x + 9;
      const ry = y - pillH / 2;

      // Pill background
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx, ry, pillW, pillH, 999);
      ctx.fillStyle =
        highlight > 0
          ? "rgba(255, 255, 255, 0.94)"
          : "rgba(255, 255, 255, 0.72)";
      ctx.fill();

      // Pill border
      ctx.lineWidth = highlight > 0 ? 1.25 : 0.9;
      ctx.strokeStyle =
        highlight > 0 ? color : "rgba(81, 78, 213, 0.22)";
      ctx.stroke();

      // Label text
      ctx.fillStyle = highlight > 0 ? color : "#454b5c";
      ctx.textBaseline = "middle";
      ctx.fillText(text, rx + padX, y + 0.5);
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Click/tap ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 3.5;
        r.alpha *= 0.96;

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(81, 78, 213, ${r.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (r.radius >= r.maxRadius || r.alpha < 0.01) {
          ripples.splice(i, 1);
        }
      }

      // Update positions & draw graph edges
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.vx *= 0.992;
        p.vy *= 0.992;

        const minDrift = p.label ? 0.12 : 0.16;
        if (Math.abs(p.vx) < minDrift) p.vx += (Math.random() - 0.5) * 0.03;
        if (Math.abs(p.vy) < minDrift) p.vy += (Math.random() - 0.5) * 0.03;

        let pointerProximity = 0;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist < pointerRadius && dist > 0) {
            pointerProximity = (pointerRadius - dist) / pointerRadius;
            p.x += (dx / dist) * pointerProximity * 1.9;
            p.y += (dy / dist) * pointerProximity * 1.9;

            // Tether line to pointer
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(81, 78, 213, ${pointerProximity * 0.35})`;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        const margin = p.label ? 90 : 12;
        if (p.x < -margin) p.x = width + margin;
        if (p.x > width + margin) p.x = -margin;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // Connect graph edges between nearby nodes
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < linkDistance) {
            const bothLabeled = Boolean(p.label && p2.label);
            const alpha =
              (1 - dist / linkDistance) * (bothLabeled ? 0.34 : 0.2);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(81, 78, 213, ${alpha})`;
            ctx.lineWidth = bothLabeled ? 1.15 : 0.85;
            ctx.stroke();
          }
        }

        // Draw node dot (with halo for SHL word nodes)
        if (p.label) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius + 4 + pointerProximity * 3, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(81, 78, 213, 0.14)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + pointerProximity * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        // Draw SHL word pill attached to the node
        if (p.label) {
          drawPill(p.label, p.x, p.y, p.color, pointerProximity);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("mouseleave", handlePointerLeave);
      window.removeEventListener("click", handleClickOrTap);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle Architectural Dot Matrix */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(#c6cbe0 1px, transparent 1px), radial-gradient(#c6cbe0 1px, #f4f5fb 1px)",
          backgroundSize: "32px 32px",
          backgroundPosition: "0 0, 16px 16px",
        }}
      />

      {/* Ambient Floating Gradient Orbs */}
      <div className="animate-blob-slow absolute -top-32 -left-24 h-120 w-120 rounded-full bg-gradient-to-br from-[#514ed5]/18 via-[#7d7af5]/10 to-transparent blur-3xl" />
      <div className="animate-blob-reverse absolute -right-28 top-1/4 h-128 w-128 rounded-full bg-gradient-to-bl from-[#3976c5]/16 via-[#514ed5]/10 to-transparent blur-3xl" />
      <div className="animate-blob-slow absolute -bottom-36 left-1/3 h-112 w-112 rounded-full bg-gradient-to-tr from-[#27875c]/14 via-[#514ed5]/10 to-transparent blur-3xl" />

      {/* Interactive Pointer Spotlight */}
      <div
        ref={spotlightRef}
        style={{ opacity: 0 }}
        className="absolute top-0 left-0 h-130 w-130 rounded-full bg-[radial-gradient(circle,rgba(81,78,213,0.14)_0%,rgba(57,118,197,0.06)_40%,transparent_70%)] transition-opacity duration-300 will-change-transform"
      />

      {/* Live Interactive Graph Canvas with SHL Nodes */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}