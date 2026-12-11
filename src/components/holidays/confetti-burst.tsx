"use client";

import { useEffect } from "react";

interface ConfettiBurstProps {
  burstKey: number;
  onComplete: () => void;
}

const CONFETTI_PIECES = [
  { x: 14, color: "#6366f1", delay: 0, rot: 25, size: 7 },
  { x: 22, color: "#f97316", delay: 40, rot: -40, size: 6 },
  { x: 30, color: "#ec4899", delay: 80, rot: 55, size: 8 },
  { x: 38, color: "#10b981", delay: 20, rot: -20, size: 6 },
  { x: 46, color: "#38bdf8", delay: 110, rot: 35, size: 7 },
  { x: 52, color: "#8b5cf6", delay: 50, rot: -50, size: 8 },
  { x: 60, color: "#f43f5e", delay: 90, rot: 20, size: 6 },
  { x: 68, color: "#14b8a6", delay: 30, rot: -35, size: 7 },
  { x: 76, color: "#a855f7", delay: 70, rot: 45, size: 6 },
  { x: 84, color: "#fb923c", delay: 10, rot: -25, size: 8 },
  { x: 26, color: "#60a5fa", delay: 120, rot: 65, size: 6 },
  { x: 72, color: "#34d399", delay: 60, rot: -60, size: 7 },
] as const;

export function ConfettiBurst({ burstKey, onComplete }: ConfettiBurstProps) {
  useEffect(() => {
    if (burstKey === 0) return;
    const timer = window.setTimeout(onComplete, 1450);
    return () => window.clearTimeout(timer);
  }, [burstKey, onComplete]);

  if (burstKey === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="shl-confetti-layer pointer-events-none fixed inset-x-0 top-0 z-[60] h-72 overflow-hidden"
      key={burstKey}
    >
      {CONFETTI_PIECES.map((piece, index) => (
        <span
          className="shl-confetti-piece absolute top-0 rounded-sm opacity-0"
          key={index}
          style={{
            left: `${piece.x}%`,
            width: `${piece.size}px`,
            height: `${piece.size * 1.45}px`,
            backgroundColor: piece.color,
            animationDelay: `${piece.delay}ms`,
            transform: `rotate(${piece.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}
