"use client";

import { useEffect } from "react";

interface ConfettiBurstProps {
  burstKey: number;
  onComplete: () => void;
}

const CONFETTI_PIECES = [
  { x: 14, color: "#193B54", delay: 0, rot: 25, size: 7 },
  { x: 22, color: "#286B85", delay: 40, rot: -40, size: 6 },
  { x: 30, color: "#4AA7B6", delay: 80, rot: 55, size: 8 },
  { x: 38, color: "#0D9488", delay: 20, rot: -20, size: 6 },
  { x: 46, color: "#A6DDE0", delay: 110, rot: 35, size: 7 },
  { x: 52, color: "#0284C7", delay: 50, rot: -50, size: 8 },
  { x: 60, color: "#F59E0B", delay: 90, rot: 20, size: 6 },
  { x: 68, color: "#14B8A6", delay: 30, rot: -35, size: 7 },
  { x: 76, color: "#286B85", delay: 70, rot: 45, size: 6 },
  { x: 84, color: "#4AA7B6", delay: 10, rot: -25, size: 8 },
  { x: 26, color: "#38BDF8", delay: 120, rot: 65, size: 6 },
  { x: 72, color: "#0F766E", delay: 60, rot: -60, size: 7 },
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
