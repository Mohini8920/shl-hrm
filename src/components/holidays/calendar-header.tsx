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
    <div className="border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6]/85 via-white/85 to-[#A6DDE0]/25 px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-[#286B85]/25 bg-gradient-to-br from-[#193B54]/14 via-[#286B85]/14 to-[#4AA7B6]/18 text-[#193B54] shadow-[inset_0_1px_0_rgba(255,255,255,0.92)] sm:size-11"
          >
            <CalendarDays size={19} strokeWidth={1.9} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-[-0.03em] text-[#111D2D] sm:text-xl">
                {monthTitle}
              </h2>
              {isLoadingYear && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#4AA7B6]/35 bg-[#EAF9F6] px-2 py-0.5 text-[10px] font-semibold text-[#193B54]">
                  <Loader2 className="animate-spin" size={10} />
                  Loading {year}…
                </span>
              )}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#436070]">
              <span className="tabular-nums">
                {monthHolidayCount}{" "}
                {monthHolidayCount === 1 ? "holiday" : "holidays"} this month
              </span>
              <span aria-hidden="true" className="text-[#A6DDE0]">
                ·
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Sparkles size={11} className="text-[#286B85]" />
                {yearHolidayCount} in {year}
              </span>
            </p>
          </div>
        </div>

        <div className="shl-no-print flex flex-wrap items-center gap-2">
          {/* Calendar / List View Switcher */}
          <div
            aria-label="Display view mode"
            className="inline-flex items-center rounded-2xl border border-[#A6DDE0]/70 bg-white/85 p-1 shadow-[0_2px_8px_-4px_rgba(17,29,45,0.08)]"
            role="group"
          >
            <button
              aria-pressed={displayMode === "calendar"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40 ${
                displayMode === "calendar"
                  ? "bg-gradient-to-r from-[#286B85] to-[#193B54] text-white shadow-xs"
                  : "text-[#436070] hover:text-[#111D2D]"
              }`}
              onClick={() => onDisplayModeChange("calendar")}
              type="button"
            >
              <LayoutGrid size={13} />
              <span>Calendar</span>
            </button>
            <button
              aria-pressed={displayMode === "list"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40 ${
                displayMode === "list"
                  ? "bg-gradient-to-r from-[#286B85] to-[#193B54] text-white shadow-xs"
                  : "text-[#436070] hover:text-[#111D2D]"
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
            className="inline-flex items-center rounded-2xl border border-[#A6DDE0]/70 bg-white/90 p-1 shadow-[0_2px_8px_-4px_rgba(17,29,45,0.08)] backdrop-blur-md"
            role="group"
          >
            <button
              aria-label="Previous year"
              className="flex size-8 items-center justify-center rounded-xl text-[#436070] transition-all duration-150 hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
              onClick={onPrevYear}
              title="Previous year"
              type="button"
            >
              <ChevronsLeft size={15} strokeWidth={2} />
            </button>

            <button
              aria-label="Previous month"
              className="flex size-8 items-center justify-center rounded-xl text-[#286B85] transition-all duration-150 hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
              onClick={onPrevMonth}
              title="Previous month"
              type="button"
            >
              <ChevronLeft size={16} strokeWidth={2} />
            </button>

            <button
              className={`h-8 rounded-xl px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40 ${
                isCurrentMonthView
                  ? "bg-gradient-to-r from-[#286B85]/16 to-[#4AA7B6]/20 text-[#193B54]"
                  : "text-[#193B54] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
              }`}
              onClick={onToday}
              type="button"
            >
              Today
            </button>

            <button
              aria-label="Next month"
              className="flex size-8 items-center justify-center rounded-xl text-[#286B85] transition-all duration-150 hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
              onClick={onNextMonth}
              title="Next month"
              type="button"
            >
              <ChevronRight size={16} strokeWidth={2} />
            </button>

            <button
              aria-label="Next year"
              className="flex size-8 items-center justify-center rounded-xl text-[#436070] transition-all duration-150 hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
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
                  ? "bg-gradient-to-b from-[#286B85] to-[#193B54] text-white shadow-xs"
                  : "border border-[#A6DDE0]/70 bg-white/85 text-[#355666] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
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
