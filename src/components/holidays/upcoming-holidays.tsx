"use client";

import {
  ArrowRight,
  Building2,
  CalendarClock,
  Flag,
  Flame,
  HeartHandshake,
  MapPin,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  formatDayOfWeek,
  formatDaysRemainingLabel,
  formatShortDate,
} from "@/lib/holidays/date-utils";
import {
  HOLIDAY_CATEGORY_META,
  type HolidayCategory,
  type HolidayOccurrence,
  type UpcomingHolidayItem,
} from "@/lib/holidays/types";

interface UpcomingHolidaysProps {
  items: UpcomingHolidayItem[];
  totalCount: number;
  onSelectOccurrence: (occurrence: HolidayOccurrence) => void;
  onViewAll: () => void;
}

function CategoryFestiveIcon({ category }: { category: HolidayCategory }) {
  switch (category) {
    case "national":
      return <Flag size={16} strokeWidth={1.9} />;
    case "festival":
      return <Sparkles size={16} strokeWidth={1.9} />;
    case "religious":
      return <Flame size={16} strokeWidth={1.9} />;
    case "company":
      return <Building2 size={16} strokeWidth={1.9} />;
    case "optional":
      return <Sun size={16} strokeWidth={1.9} />;
  }
}

export function UpcomingHolidays({
  items,
  totalCount,
  onSelectOccurrence,
  onViewAll,
}: UpcomingHolidaysProps) {
  const topThree = items.slice(0, 3);

  return (
    <section className="flex flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/76 shadow-[0_16px_42px_-20px_rgba(24,29,48,0.16),inset_0_1px_0_rgba(255,255,255,0.94)] ring-1 ring-slate-900/[0.045] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3 border-b border-slate-900/[0.06] bg-gradient-to-r from-sky-50/55 via-white/80 to-violet-50/45 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-xl border border-sky-400/25 bg-gradient-to-br from-sky-500/16 to-indigo-500/12 text-sky-700"
          >
            <CalendarClock size={16} strokeWidth={1.9} />
          </span>
          <div>
            <h3 className="text-sm font-semibold tracking-[-0.015em] text-[#151925]">
              Upcoming Holidays
            </h3>
            <p className="text-[11px] text-[#70778a]">
              Next {topThree.length} upcoming{" "}
              {topThree.length === 1 ? "observance" : "observances"}
            </p>
          </div>
        </div>

        <button
          className="shl-no-print inline-flex items-center gap-1 rounded-xl border border-slate-900/[0.08] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#433fc2] shadow-xs transition hover:bg-indigo-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
          onClick={onViewAll}
          type="button"
        >
          <span>View all ({totalCount})</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {topThree.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-2xl border border-slate-900/[0.06] bg-slate-50 text-[#8890a2]"
          >
            <HeartHandshake size={19} strokeWidth={1.7} />
          </span>
          <p className="mt-3 text-sm font-semibold text-[#2d3344]">
            No upcoming holidays scheduled
          </p>
          <p className="mt-1 text-xs leading-5 text-[#7a8193]">
            Add a company holiday or switch to an upcoming year to review future
            celebrations.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {topThree.map((item) => {
            const meta = HOLIDAY_CATEGORY_META[item.holiday.category];
            const countdown = formatDaysRemainingLabel(item.daysRemaining);
            const isSoon = item.daysRemaining <= 15;

            return (
              <button
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/95 bg-gradient-to-br from-white/95 via-white/85 to-slate-50/75 p-4 text-left shadow-[0_8px_22px_-14px_rgba(24,29,48,0.18)] ring-1 ring-slate-900/[0.045] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-16px_rgba(40,48,96,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
                key={`${item.holiday.id}-${item.occurrenceDate}`}
                onClick={() => onSelectOccurrence(item)}
                type="button"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex size-9 items-center justify-center rounded-xl border ${meta.iconBgClass}`}
                    >
                      <CategoryFestiveIcon category={item.holiday.category} />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
                        isSoon
                          ? "border border-indigo-400/30 bg-indigo-500/10 text-[#433fc2]"
                          : "border border-slate-900/[0.07] bg-slate-900/[0.04] text-[#4c5364]"
                      }`}
                    >
                      {countdown}
                    </span>
                  </div>

                  <p className="mt-3.5 line-clamp-1 text-sm font-semibold text-[#151925] transition-colors group-hover:text-[#433fc2]">
                    {item.holiday.name}
                  </p>
                  <p className="mt-1 text-xs text-[#646b7c]">
                    {formatShortDate(item.occurrenceDate)} ·{" "}
                    {formatDayOfWeek(item.occurrenceDate)}
                  </p>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-1.5 pt-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  {item.holiday.region && item.holiday.region !== "All India" && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#697082]">
                      <MapPin size={9} />
                      {item.holiday.region}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
