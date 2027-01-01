"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarClock, CalendarDays, Flag, Sparkles } from "lucide-react";
import type { CategoryFilterValue, PolicyFilterValue } from "./holiday-filters";

interface HolidayStatsCardsProps {
  year: number;
  totalCount: number;
  upcomingCount: number;
  nationalCount: number;
  optionalCount: number;
  selectedCategory: CategoryFilterValue;
  selectedPolicy: PolicyFilterValue;
  onSelectCategory: (category: CategoryFilterValue) => void;
  onSelectPolicy: (policy: PolicyFilterValue) => void;
}

function AnimatedNumber({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      const frame = window.requestAnimationFrame(() => setDisplayValue(value));
      return () => window.cancelAnimationFrame(frame);
    }

    let frameId = 0;
    const duration = 360;
    const startValue = displayValue;
    const delta = value - startValue;
    if (delta === 0) return;

    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + delta * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };
    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span className="tabular-nums">{displayValue.toLocaleString()}</span>;
}

function TiltGlassCard({
  children,
  className,
  onClick,
  ariaPressed,
}: {
  children: React.ReactNode;
  className: string;
  onClick?: () => void;
  ariaPressed?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }

    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 6;
    const rotateX = (0.5 - (y / rect.height)) * 6;

    el.style.setProperty("--spot-x", `${x}px`);
    el.style.setProperty("--spot-y", `${y}px`);
    el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";
  };

  if (onClick) {
    return (
      <div
        className="will-change-transform transition-transform duration-200 ease-out"
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        ref={cardRef}
      >
        <button
          aria-pressed={ariaPressed}
          className={`${className} shl-spotlight-card w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/50`}
          onClick={onClick}
          type="button"
        >
          {children}
        </button>
      </div>
    );
  }

  return (
    <div
      className="will-change-transform transition-transform duration-200 ease-out"
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      ref={cardRef}
    >
      <article className={`${className} shl-spotlight-card`}>{children}</article>
    </div>
  );
}

export function HolidayStatsCards({
  year,
  totalCount,
  upcomingCount,
  nationalCount,
  optionalCount,
  selectedCategory,
  selectedPolicy,
  onSelectCategory,
  onSelectPolicy,
}: HolidayStatsCardsProps) {
  const cards = [
    {
      key: "total",
      label: "Total Holidays",
      value: totalCount,
      subtitle: `Across ${year}`,
      icon: CalendarDays,
      gradientClass: "from-indigo-500/[0.1] via-violet-400/[0.06] to-white/85",
      iconWrapClass:
        "border-indigo-400/25 bg-gradient-to-br from-indigo-500/18 to-violet-500/12 text-indigo-700",
      isActive: selectedCategory === "all" && selectedPolicy === "all",
      onClick: () => {
        onSelectCategory("all");
        onSelectPolicy("all");
      },
    },
    {
      key: "upcoming",
      label: "Upcoming Holidays",
      value: upcomingCount,
      subtitle: "From today onward",
      icon: CalendarClock,
      gradientClass: "from-sky-500/[0.11] via-blue-400/[0.06] to-white/85",
      iconWrapClass:
        "border-sky-400/25 bg-gradient-to-br from-sky-500/18 to-blue-500/12 text-sky-700",
      isActive: false,
      onClick: () => document.getElementById("upcoming-holidays")?.scrollIntoView({ block: "start" }),
    },
    {
      key: "national",
      label: "National Holidays",
      value: nationalCount,
      subtitle: "Mandatory nationwide",
      icon: Flag,
      gradientClass: "from-emerald-400/[0.11] via-teal-300/[0.06] to-white/85",
      iconWrapClass:
        "border-emerald-400/25 bg-gradient-to-br from-emerald-500/18 to-teal-500/12 text-emerald-700",
      isActive: selectedCategory === "national",
      onClick: () => {
        onSelectPolicy("all");
        onSelectCategory(selectedCategory === "national" ? "all" : "national");
      },
    },
    {
      key: "optional",
      label: "Optional Holidays",
      value: optionalCount,
      subtitle: "Restricted & regional",
      icon: Sparkles,
      gradientClass: "from-orange-400/[0.12] via-rose-300/[0.07] to-white/85",
      iconWrapClass:
        "border-orange-400/25 bg-gradient-to-br from-orange-500/18 to-rose-400/12 text-orange-700",
      isActive: selectedPolicy === "restricted_optional",
      onClick: () => {
        onSelectCategory("all");
        onSelectPolicy(
          selectedPolicy === "restricted_optional"
            ? "all"
            : "restricted_optional",
        );
      },
    },
  ];

  return (
    <section
      aria-label="Holiday summary statistics"
      className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <TiltGlassCard
            ariaPressed={card.key === "upcoming" ? undefined : card.isActive}
            className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br ${card.gradientClass} p-5 shadow-[0_14px_34px_-20px_rgba(24,29,48,0.22),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl transition-shadow duration-200 hover:shadow-[0_22px_44px_-20px_rgba(32,40,86,0.26),inset_0_1px_0_rgba(255,255,255,0.96)] ${
              card.isActive && card.key !== "total"
                ? "border-indigo-400/45 ring-2 ring-indigo-500/20"
                : "border-white/90 ring-1 ring-slate-900/[0.045]"
            }`}
            key={card.key}
            onClick={card.onClick}
          >
            <div className="relative flex items-center justify-between gap-2">
              <span
                className={`flex size-10 items-center justify-center rounded-2xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-transform duration-200 group-hover:scale-105 ${card.iconWrapClass}`}
              >
                <Icon size={18} strokeWidth={1.9} />
              </span>
              {card.isActive && card.key !== "total" && (
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#433fc2] shadow-xs">
                  Active
                </span>
              )}
            </div>
            <p className="relative mt-4 text-[32px] font-semibold leading-none tracking-[-0.04em] text-[#151925]">
              <AnimatedNumber value={card.value} />
            </p>
            <p className="relative mt-2.5 text-xs font-semibold text-[#2d3344]">
              {card.label}
            </p>
            <p className="relative mt-0.5 text-[11px] text-[#6d7487]">
              {card.subtitle}
            </p>
          </TiltGlassCard>
        );
      })}
    </section>
  );
}
