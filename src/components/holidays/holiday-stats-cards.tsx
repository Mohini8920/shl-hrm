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
          className={`${className} shl-spotlight-card w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/50`}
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
      gradientClass: "from-[#193B54]/[0.11] via-[#286B85]/[0.06] to-[#EAF9F6]/85",
      iconWrapClass:
        "border-[#193B54]/20 bg-gradient-to-br from-[#193B54]/18 to-[#286B85]/14 text-[#111D2D]",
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
      gradientClass: "from-[#286B85]/[0.12] via-[#4AA7B6]/[0.08] to-[#EAF9F6]/85",
      iconWrapClass:
        "border-[#286B85]/25 bg-gradient-to-br from-[#286B85]/18 to-[#4AA7B6]/14 text-[#193B54]",
      isActive: false,
      onClick: undefined,
    },
    {
      key: "national",
      label: "National Holidays",
      value: nationalCount,
      subtitle: "Mandatory nationwide",
      icon: Flag,
      gradientClass: "from-teal-500/[0.11] via-[#4AA7B6]/[0.07] to-[#EAF9F6]/85",
      iconWrapClass:
        "border-teal-500/25 bg-gradient-to-br from-teal-500/18 to-[#4AA7B6]/14 text-teal-800",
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
      gradientClass: "from-[#4AA7B6]/[0.14] via-[#A6DDE0]/[0.14] to-[#EAF9F6]/85",
      iconWrapClass:
        "border-[#4AA7B6]/30 bg-gradient-to-br from-[#4AA7B6]/20 to-[#A6DDE0]/25 text-[#193B54]",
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
            ariaPressed={card.onClick ? card.isActive : undefined}
            className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br ${card.gradientClass} p-5 shadow-[0_14px_34px_-20px_rgba(17,29,45,0.22),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl transition-shadow duration-200 hover:shadow-[0_22px_44px_-20px_rgba(25,59,84,0.28),inset_0_1px_0_rgba(255,255,255,0.96)] ${
              card.isActive && card.key !== "total"
                ? "border-[#286B85]/50 ring-2 ring-[#4AA7B6]/30"
                : "border-[#A6DDE0]/55 ring-1 ring-[#111D2D]/[0.04]"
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
                <span className="rounded-full bg-[#193B54] px-2.5 py-0.5 text-[10px] font-semibold text-[#EAF9F6] shadow-xs">
                  Active
                </span>
              )}
            </div>
            <p className="relative mt-4 text-[32px] font-semibold leading-none tracking-[-0.04em] text-[#111D2D]">
              <AnimatedNumber value={card.value} />
            </p>
            <p className="relative mt-2.5 text-xs font-semibold text-[#193B54]">
              {card.label}
            </p>
            <p className="relative mt-0.5 text-[11px] text-[#4c6b7a]">
              {card.subtitle}
            </p>
          </TiltGlassCard>
        );
      })}
    </section>
  );
}
