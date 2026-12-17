"use client";

import { CalendarRange, Compass, Sun } from "lucide-react";
import {
  formatShortDateNoYear,
  getShortMonthName,
} from "@/lib/holidays/date-utils";
import type {
  HolidayOccurrence,
  LongWeekendItem,
} from "@/lib/holidays/types";

interface YearlyOverviewProps {
  year: number;
  activeMonth: number;
  yearOccurrences: HolidayOccurrence[];
  longWeekends: LongWeekendItem[];
  summaryCounts: {
    total: number;
    national: number;
    optional: number;
    company: number;
  };
  onSelectMonth: (month: number) => void;
  onSelectOccurrence: (occurrence: HolidayOccurrence) => void;
}

export function YearlyOverview({
  year,
  activeMonth,
  yearOccurrences,
  longWeekends,
  summaryCounts,
  onSelectMonth,
  onSelectOccurrence,
}: YearlyOverviewProps) {
  const byMonth = Array.from({ length: 12 }, (_, idx) => {
    const monthNumber = idx + 1;
    const prefix = `${String(year).padStart(4, "0")}-${String(monthNumber).padStart(2, "0")}-`;
    const count = yearOccurrences.filter((o) =>
      o.occurrenceDate.startsWith(prefix),
    ).length;
    return {
      monthNumber,
      shortName: getShortMonthName(monthNumber),
      count,
    };
  });

  const maxCount = Math.max(1, ...byMonth.map((m) => m.count));
  const nextLongWeekends = longWeekends.slice(0, 3);

  return (
    <section className="flex flex-col justify-between gap-5 rounded-3xl border border-white/90 bg-white/78 p-5 shadow-[0_16px_42px_-20px_rgba(24,29,48,0.16),inset_0_1px_0_rgba(255,255,255,0.94)] ring-1 ring-slate-900/[0.045] backdrop-blur-xl">
      <div>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-xl border border-violet-400/25 bg-gradient-to-br from-violet-500/14 to-sky-400/12 text-violet-700"
            >
              <CalendarRange size={15} strokeWidth={1.9} />
            </span>
            <div>
              <h3 className="text-sm font-semibold tracking-[-0.015em] text-[#151925]">
                {year} Annual Overview
              </h3>
              <p className="text-[11px] text-[#70778a]">
                Monthly cadence &amp; upcoming long weekends
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-full border border-indigo-300/40 bg-indigo-500/10 px-2.5 py-0.5 font-semibold text-indigo-800 tabular-nums">
              {summaryCounts.national} National
            </span>
            <span className="rounded-full border border-emerald-300/45 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-800 tabular-nums">
              {summaryCounts.company} Company
            </span>
            <span className="rounded-full border border-sky-300/45 bg-sky-500/10 px-2.5 py-0.5 font-semibold text-sky-800 tabular-nums">
              {summaryCounts.optional} Optional
            </span>
          </div>
        </div>

        {/* Compact Monthly Distribution Bar Chart */}
        <div
          aria-label={`Monthly holiday distribution chart for ${year}`}
          className="mt-4 rounded-2xl border border-slate-900/[0.05] bg-gradient-to-b from-[#faf9fc]/80 to-white/85 px-3 pb-3 pt-4"
        >
          <div className="grid h-24 grid-cols-12 items-end gap-1.5 sm:gap-2">
            {byMonth.map(({ monthNumber, shortName, count }) => {
              const isActive = monthNumber === activeMonth;
              const heightPct =
                count === 0 ? 8 : Math.max(22, Math.round((count / maxCount) * 100));

              return (
                <button
                  aria-current={isActive ? "date" : undefined}
                  aria-label={`${shortName} ${year}: ${count} ${count === 1 ? "holiday" : "holidays"}`}
                  className="group flex h-full flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
                  key={monthNumber}
                  onClick={() => onSelectMonth(monthNumber)}
                  title={`${shortName} ${year}: ${count} ${count === 1 ? "holiday" : "holidays"}`}
                  type="button"
                >
                  <span
                    className={`text-[10px] font-semibold tabular-nums transition-colors ${
                      isActive
                        ? "text-[#433fc2]"
                        : count > 0
                          ? "text-[#4c5364] group-hover:text-[#151925]"
                          : "text-transparent group-hover:text-[#9aa1b2]"
                    }`}
                  >
                    {count}
                  </span>

                  <div className="flex w-full flex-1 items-end justify-center">
                    <span
                      className={`block w-full max-w-[18px] rounded-t-lg transition-all duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[#514ed5]/50 ${
                        isActive
                          ? "bg-gradient-to-t from-[#514ed5] via-indigo-400 to-sky-400 shadow-[0_4px_12px_-3px_rgba(81,78,213,0.5)]"
                          : count > 0
                            ? "bg-gradient-to-t from-violet-400/55 via-sky-300/60 to-emerald-300/60 group-hover:from-indigo-500/80 group-hover:to-sky-400/80"
                            : "bg-slate-200/75 group-hover:bg-slate-300/80"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>

                  <span
                    className={`text-[10px] font-semibold ${
                      isActive
                        ? "text-[#433fc2]"
                        : "text-[#6d7487] group-hover:text-[#151925]"
                    }`}
                  >
                    {shortName.slice(0, 3)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Upcoming Long Weekends */}
      <div className="border-t border-slate-900/[0.06] pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Compass size={14} className="text-orange-500" />
            <h4 className="text-xs font-semibold text-[#151925]">
              Upcoming Long Weekends
            </h4>
          </div>
          <span className="rounded-full border border-orange-300/45 bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-orange-800">
            {longWeekends.length} in {year}
          </span>
        </div>

        {nextLongWeekends.length === 0 ? (
          <p className="mt-2.5 flex items-center gap-2 rounded-2xl border border-dashed border-slate-900/[0.08] bg-white/55 px-3.5 py-3 text-xs text-[#70778a]">
            <Sun size={14} className="shrink-0 text-amber-500" />
            <span>
              No remaining 3+ day long weekends in {year}. Check an upcoming
              year to plan ahead.
            </span>
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {nextLongWeekends.map((lw) => {
              const primaryHoliday = lw.holidays[0];
              const names = Array.from(
                new Set(lw.holidays.map((h) => h.holiday.name)),
              ).join(" + ");

              return (
                <li key={lw.id}>
                  <button
                    className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-white/95 bg-gradient-to-r from-orange-50/55 via-white/90 to-emerald-50/45 px-3.5 py-2.5 text-left shadow-xs ring-1 ring-slate-900/[0.04] transition hover:-translate-y-px hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
                    onClick={() => {
                      if (primaryHoliday) onSelectOccurrence(primaryHoliday);
                    }}
                    type="button"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#151925] group-hover:text-[#433fc2]">
                        {names}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#646b7c]">
                        {formatShortDateNoYear(lw.startDate)} –{" "}
                        {formatShortDateNoYear(lw.endDate)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-semibold tabular-nums text-emerald-800">
                      {lw.totalDays} days
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
