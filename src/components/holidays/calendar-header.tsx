"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LayoutGrid,
  List,
  Loader2,
  Sparkles,
} from "lucide-react";
import { getMonthTitle, getShortMonthName } from "@/lib/holidays/date-utils";

export type CalendarDisplayMode = "calendar" | "list";

interface CalendarHeaderProps {
  year: number;
  month: number;
  displayMode: CalendarDisplayMode;
  isCurrentMonthView: boolean;
  isLoadingYear: boolean;
  monthHolidayCount: number;
  yearHolidayCount: number;
  onDisplayModeChange: (mode: CalendarDisplayMode) => void;
  onSelectMonth: (month: number) => void;
  onPrevYear: () => void;
  onNextYear: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
}

export function CalendarHeader({
  year,
  month,
  displayMode,
  isCurrentMonthView,
  isLoadingYear,
  monthHolidayCount,
  yearHolidayCount,
  onDisplayModeChange,
  onSelectMonth,
  onPrevYear,
  onNextYear,
  onPrevMonth,
  onNextMonth,
  onToday,
}: CalendarHeaderProps) {
  const monthTitle = getMonthTitle(year, month);

  return (
    <div className="border-b border-slate-900/[0.06] bg-gradient-to-r from-indigo-50/45 via-white/80 to-orange-50/30 px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-sky-400/15 text-[#4642c8] shadow-[inset_0_1px_0_rgba(255,255,255,0.92)] sm:size-11"
          >
            <CalendarDays size={19} strokeWidth={1.9} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-[-0.03em] text-[#151925] sm:text-xl">
                {monthTitle}
              </h2>
              {isLoadingYear && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-50/90 px-2 py-0.5 text-[10px] font-semibold text-[#433fc2]">
                  <Loader2 className="animate-spin" size={10} />
                  Loading {year}…
                </span>
              )}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#646b7c]">
              <span className="tabular-nums">
                {monthHolidayCount}{" "}
                {monthHolidayCount === 1 ? "holiday" : "holidays"} this month
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Sparkles size={11} className="text-violet-500" />
                {yearHolidayCount} in {year}
              </span>
            </p>
          </div>
        </div>

        <div className="shl-no-print flex flex-wrap items-center gap-2">
          {/* Calendar / List View Switcher */}
          <div
            aria-label="Display view mode"
            className="inline-flex items-center rounded-2xl border border-slate-900/[0.08] bg-white/85 p-1 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)]"
            role="group"
          >
            <button
              aria-pressed={displayMode === "calendar"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 ${
                displayMode === "calendar"
                  ? "bg-gradient-to-r from-indigo-500/14 to-violet-500/14 text-[#433fc2]"
                  : "text-[#5d6475] hover:text-[#151925]"
              }`}
              onClick={() => onDisplayModeChange("calendar")}
              type="button"
            >
              <LayoutGrid size={13} />
              <span>Calendar</span>
            </button>
            <button
              aria-pressed={displayMode === "list"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 ${
                displayMode === "list"
                  ? "bg-gradient-to-r from-indigo-500/14 to-violet-500/14 text-[#433fc2]"
                  : "text-[#5d6475] hover:text-[#151925]"
              }`}
              onClick={() => onDisplayModeChange("list")}
              type="button"
            >
              <List size={13} />
              <span>List</span>
            </button>
          </div>

          {/* Month & Year Navigation */}
          <div
            aria-label="Calendar month and year navigation"
            className="inline-flex items-center rounded-2xl border border-slate-900/[0.08] bg-white/90 p-1 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)] backdrop-blur-md"
            role="group"
          >
            <button
              aria-label="Previous year"
              className="flex size-8 items-center justify-center rounded-xl text-[#646b7c] transition-all duration-150 hover:bg-slate-900/[0.05] hover:text-[#151925] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
              onClick={onPrevYear}
              title="Previous year"
              type="button"
            >
              <ChevronsLeft size={15} strokeWidth={2} />
            </button>

            <button
              aria-label="Previous month"
              className="flex size-8 items-center justify-center rounded-xl text-[#4c5364] transition-all duration-150 hover:bg-slate-900/[0.05] hover:text-[#151925] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
              onClick={onPrevMonth}
              title="Previous month"
              type="button"
            >
              <ChevronLeft size={16} strokeWidth={2} />
            </button>

            <button
              className={`h-8 rounded-xl px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 ${
                isCurrentMonthView
                  ? "bg-gradient-to-r from-indigo-500/14 to-violet-500/14 text-[#433fc2]"
                  : "text-[#394050] hover:bg-slate-900/[0.05] hover:text-[#151925]"
              }`}
              onClick={onToday}
              type="button"
            >
              Today
            </button>

            <button
              aria-label="Next month"
              className="flex size-8 items-center justify-center rounded-xl text-[#4c5364] transition-all duration-150 hover:bg-slate-900/[0.05] hover:text-[#151925] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
              onClick={onNextMonth}
              title="Next month"
              type="button"
            >
              <ChevronRight size={16} strokeWidth={2} />
            </button>

            <button
              aria-label="Next year"
              className="flex size-8 items-center justify-center rounded-xl text-[#646b7c] transition-all duration-150 hover:bg-slate-900/[0.05] hover:text-[#151925] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
              onClick={onNextYear}
              title="Next year"
              type="button"
            >
              <ChevronsRight size={15} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Horizontally Scrollable Month Quick-Strip */}
      <div
        aria-label="Quick month navigation"
        className="shl-no-print -mx-1 mt-3.5 flex gap-1.5 overflow-x-auto px-1 pb-0.5 lg:hidden"
      >
        {Array.from({ length: 12 }, (_, idx) => {
          const m = idx + 1;
          const active = m === month;
          return (
            <button
              aria-current={active ? "date" : undefined}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                active
                  ? "bg-[#514ed5] text-white shadow-xs"
                  : "border border-slate-900/[0.07] bg-white/80 text-[#555c6e] hover:bg-white hover:text-[#151925]"
              }`}
              key={m}
              onClick={() => onSelectMonth(m)}
              type="button"
            >
              {getShortMonthName(m)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
