"use client";

import { useState } from "react";
import { Clock, MapPin, Plus, Repeat, ShieldCheck } from "lucide-react";
import {
  formatDayOfWeek,
  formatReadableDate,
} from "@/lib/holidays/date-utils";
import {
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  type CalendarCell,
  type HolidayOccurrence,
} from "@/lib/holidays/types";

interface CalendarDayProps {
  cell: CalendarCell;
  occurrences: HolidayOccurrence[];
  canManage: boolean;
  isMobileSelected: boolean;
  columnIndex: number; // 0 (Sun) - 6 (Sat) for smart tooltip alignment
  onSelectOccurrence: (occurrence: HolidayOccurrence) => void;
  onSelectMobileDate: (isoDate: string) => void;
  onAddOnDate: (isoDate: string) => void;
}

export function CalendarDay({
  cell,
  occurrences,
  canManage,
  isMobileSelected,
  columnIndex,
  onSelectOccurrence,
  onSelectMobileDate,
  onAddOnDate,
}: CalendarDayProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [hoveredItemKey, setHoveredItemKey] = useState<string | null>(null);
  const hasHolidays = occurrences.length > 0;
  const isPast = cell.temporalStatus === "past";
  const visibleOccurrences = occurrences.slice(0, 2);
  const overflowCount = occurrences.length - visibleOccurrences.length;

  const isElevated = popoverOpen || hoveredItemKey !== null;

  const surfaceClass = !cell.isCurrentMonth
    ? "border-transparent bg-[#f7f6f4]/55 text-[#adb3c2]"
    : cell.isToday
      ? "border-indigo-400/55 bg-gradient-to-br from-indigo-500/[0.12] via-violet-400/[0.07] to-white/95 shadow-[0_10px_24px_-12px_rgba(81,78,213,0.45)] ring-1 ring-indigo-500/25"
      : isPast
        ? hasHolidays
          ? "border-white/75 bg-white/62 opacity-85 ring-1 ring-slate-900/[0.04] hover:opacity-100 hover:bg-white/90"
          : cell.isWeekend
            ? "border-white/55 bg-[#f6f5f9]/65 text-[#8d94a6]"
            : "border-white/65 bg-white/48 text-[#8d94a6] hover:bg-white/80"
        : hasHolidays
          ? "border-white/95 bg-white/94 shadow-[0_8px_20px_-14px_rgba(24,29,48,0.2)] ring-1 ring-indigo-950/[0.055] hover:-translate-y-px hover:bg-white"
          : cell.isWeekend
            ? "border-white/75 bg-gradient-to-b from-violet-50/45 via-[#faf8fb]/80 to-rose-50/35 hover:bg-white/92"
            : "border-white/85 bg-white/72 hover:bg-white/96";

  const tooltipAlignClass =
    columnIndex <= 1
      ? "left-0"
      : columnIndex >= 5
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  const handleCellClick = () => {
    if (!cell.isCurrentMonth) return;
    onSelectMobileDate(cell.isoDate);
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 640px)").matches &&
      canManage &&
      !hasHolidays
    ) {
      onAddOnDate(cell.isoDate);
    }
  };

  return (
    <div
      aria-label={`${formatReadableDate(cell.isoDate)}${
        cell.isToday ? ", Today" : isPast ? ", Past date" : ""
      }${
        hasHolidays
          ? `, ${occurrences.length} ${occurrences.length === 1 ? "holiday" : "holidays"}`
          : ""
      }`}
      className={`group relative flex min-h-[76px] flex-col rounded-2xl border p-1.5 transition-all duration-150 sm:min-h-[112px] sm:p-2 ${surfaceClass} ${
        isElevated ? "z-40" : ""
      } ${
        isMobileSelected
          ? "ring-2 ring-[#514ed5]/50 sm:ring-1"
          : ""
      } ${
        cell.isCurrentMonth && ((canManage && !hasHolidays) || hasHolidays)
          ? "cursor-pointer"
          : ""
      }`}
      onClick={handleCellClick}
      onMouseLeave={() => {
        setPopoverOpen(false);
        setHoveredItemKey(null);
      }}
      role="gridcell"
      aria-current={cell.isToday ? "date" : undefined}
      data-outside={!cell.isCurrentMonth}
    >
      {/* Top Row: Date Badge + Temporal Cue + Add Button */}
      <div className="flex items-center justify-between gap-1">
        <span
          className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors sm:size-7 ${
            cell.isToday
              ? "bg-gradient-to-b from-[#605cef] to-[#4b46cc] text-white shadow-[0_4px_12px_-2px_rgba(81,78,213,0.58)]"
              : !cell.isCurrentMonth
                ? "font-medium text-[#b6bcc9]"
                : isPast
                  ? "font-medium text-[#8a91a3]"
                  : hasHolidays
                    ? "text-[#151925]"
                    : cell.isWeekend
                      ? "text-[#7a8194]"
                      : "text-[#323847]"
          }`}
        >
          {cell.day}
        </span>

        <div className="flex items-center gap-1">
          {cell.isToday && (
            <span className="hidden rounded-full bg-indigo-500/14 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#433fc2] sm:inline">
              TODAY
            </span>
          )}
          {canManage && cell.isCurrentMonth && (
            <button
              aria-label={`Add holiday on ${formatReadableDate(cell.isoDate)}`}
              className="shl-no-print hidden size-5 items-center justify-center rounded-full text-[#7b8294] opacity-0 transition-all duration-150 hover:bg-indigo-500/12 hover:text-[#433fc2] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 group-hover:opacity-100 sm:flex"
              onClick={(event) => {
                event.stopPropagation();
                onAddOnDate(cell.isoDate);
              }}
              title={`Add holiday on ${formatReadableDate(cell.isoDate)}`}
              type="button"
            >
              <Plus size={12} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>

      {/* Desktop / Tablet Holiday Chips with Glass Hover Tooltip */}
      {hasHolidays && (
        <div className="mt-1.5 hidden flex-col gap-1 sm:flex">
          {visibleOccurrences.map((item) => {
            const itemKey = `${item.holiday.id}-${item.occurrenceDate}`;
            const meta = HOLIDAY_CATEGORY_META[item.holiday.category];
            const policyMeta = HOLIDAY_POLICY_META[item.holiday.holiday_type];
            const isHovered = hoveredItemKey === itemKey;

            return (
              <div
                className="relative"
                key={itemKey}
                onMouseEnter={() => setHoveredItemKey(itemKey)}
                onMouseLeave={() =>
                  setHoveredItemKey((prev) => (prev === itemKey ? null : prev))
                }
              >
                <button
                  className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left text-[11px] font-semibold leading-tight shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 ${meta.pillClass} ${
                    !cell.isCurrentMonth || isPast ? "opacity-75" : ""
                  }`}
                  onBlur={() =>
                    setHoveredItemKey((prev) =>
                      prev === itemKey ? null : prev,
                    )
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    setHoveredItemKey(null);
                    onSelectOccurrence(item);
                  }}
                  onFocus={() => setHoveredItemKey(itemKey)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${meta.dotClass}`}
                  />
                  <span className="truncate">{item.holiday.name}</span>
                  {item.holiday.is_recurring && (
                    <Repeat
                      aria-label="Recurring annually"
                      className="ml-auto shrink-0 opacity-65"
                      size={9}
                    />
                  )}
                </button>

                {/* Hover / Focus Frosted-Glass Tooltip */}
                {isHovered && !popoverOpen && (
                  <div
                    className={`shl-no-print pointer-events-none absolute bottom-full z-50 mb-1.5 w-60 rounded-2xl border border-white/95 bg-white/96 p-3 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.3)] ring-1 ring-slate-900/[0.06] backdrop-blur-xl ${tooltipAlignClass}`}
                    role="tooltip"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${meta.dotClass}`}
                        />
                        {meta.label}
                      </span>
                      <span className="text-[10px] font-medium text-[#70778a]">
                        {policyMeta.shortLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#151925]">
                      {item.holiday.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#646b7c]">
                      {formatDayOfWeek(item.occurrenceDate)},{" "}
                      {formatReadableDate(item.occurrenceDate)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-slate-900/[0.06] pt-1.5 text-[10px] text-[#5d6475]">
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin size={9} />
                        {item.holiday.region ?? "All India"}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock size={9} />
                        {item.holiday.is_half_day ? "Half day" : "Full day"}
                      </span>
                      {item.holiday.is_official && (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                          <ShieldCheck size={9} />
                          Official
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {overflowCount > 0 && (
            <button
              className="px-1.5 text-left text-[10px] font-semibold text-[#4b46cc] transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
              onClick={(event) => {
                event.stopPropagation();
                setHoveredItemKey(null);
                setPopoverOpen((prev) => !prev);
              }}
              type="button"
            >
              +{overflowCount} more
            </button>
          )}
        </div>
      )}

      {/* Subtle Empty-Date Add Hint on Desktop Hover */}
      {!hasHolidays && canManage && cell.isCurrentMonth && !isPast && (
        <span className="shl-no-print mt-auto hidden text-[10px] font-medium text-[#98a0b3] opacity-0 transition-opacity duration-150 group-hover:opacity-100 sm:block">
          + Add holiday
        </span>
      )}

      {/* Mobile Compact Dots */}
      {hasHolidays && (
        <div className="mt-auto flex flex-wrap items-center gap-1 pt-1 sm:hidden">
          {occurrences.slice(0, 3).map((item) => {
            const meta = HOLIDAY_CATEGORY_META[item.holiday.category];
            return (
              <span
                className={`size-2 rounded-full ${meta.dotClass}`}
                key={`${item.holiday.id}-${item.occurrenceDate}-dot`}
              />
            );
          })}
          {occurrences.length > 3 && (
            <span className="text-[9px] font-bold text-[#4b46cc]">
              +{occurrences.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Multi-Holiday Popover (+N more) */}
      {popoverOpen && overflowCount > 0 && (
        <div
          className={`shl-modal-enter absolute top-full z-50 mt-1.5 w-64 rounded-2xl border border-white/95 bg-white/96 p-2.5 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.3)] ring-1 ring-slate-900/[0.06] backdrop-blur-xl ${tooltipAlignClass}`}
          onClick={(event) => event.stopPropagation()}
        >
          <p className="px-1.5 pb-1.5 text-[11px] font-semibold text-[#646b7c]">
            {formatReadableDate(cell.isoDate)}
          </p>
          <div className="space-y-1">
            {occurrences.map((item) => {
              const meta = HOLIDAY_CATEGORY_META[item.holiday.category];
              return (
                <button
                  className="flex w-full items-start gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-50"
                  key={`pop-${item.holiday.id}-${item.occurrenceDate}`}
                  onClick={() => {
                    setPopoverOpen(false);
                    onSelectOccurrence(item);
                  }}
                  type="button"
                >
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${meta.dotClass}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#151925]">
                      {item.holiday.name}
                    </p>
                    <p className="flex items-center gap-1 text-[10px] text-[#70778a]">
                      <span>{meta.label}</span>
                      <span>·</span>
                      <MapPin size={9} />
                      <span className="truncate">
                        {item.holiday.region ?? "All India"}
                      </span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
