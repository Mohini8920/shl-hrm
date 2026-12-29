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
    <section className="flex flex-col overflow-hidden rounded-3xl border border-[#A6DDE0]/60 bg-white/78 shadow-[0_16px_42px_-20px_rgba(17,29,45,0.18),inset_0_1px_0_rgba(255,255,255,0.94)] ring-1 ring-[#111D2D]/[0.04] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3 border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6]/90 via-white/85 to-[#A6DDE0]/25 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-xl border border-[#286B85]/25 bg-gradient-to-br from-[#286B85]/16 to-[#4AA7B6]/18 text-[#193B54]"
          >
            <CalendarClock size={16} strokeWidth={1.9} />
          </span>
          <div>
            <h3 className="text-sm font-semibold tracking-[-0.015em] text-[#111D2D]">
              Upcoming Holidays
            </h3>
            <p className="text-[11px] text-[#4c6b7a]">
              Next {topThree.length} upcoming{" "}
              {topThree.length === 1 ? "observance" : "observances"}
            </p>
          </div>
        </div>

        <button
          className="shl-no-print inline-flex items-center gap-1 rounded-xl border border-[#A6DDE0]/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#193B54] shadow-xs transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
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
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#A6DDE0]/55 bg-gradient-to-br from-white/95 via-[#F7FDFE]/90 to-[#EAF9F6]/75 p-4 text-left shadow-[0_8px_22px_-14px_rgba(17,29,45,0.18)] ring-1 ring-[#111D2D]/[0.04] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4AA7B6]/70 hover:shadow-[0_16px_30px_-16px_rgba(25,59,84,0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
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
                          ? "border border-[#286B85]/30 bg-gradient-to-r from-[#286B85]/14 to-[#4AA7B6]/18 text-[#193B54]"
                          : "border border-[#A6DDE0]/60 bg-[#EAF9F6]/80 text-[#286B85]"
                      }`}
                    >
                      {countdown}
                    </span>
                  </div>

                  <p className="mt-3.5 line-clamp-1 text-sm font-semibold text-[#111D2D] transition-colors group-hover:text-[#286B85]">
                    {item.holiday.name}
                  </p>
                  <p className="mt-1 text-xs text-[#4c6b7a]">
                    {formatShortDate(item.occurrenceDate)} ·{" "}
                    {formatDayOfWeek(item.occurrenceDate)}
                  </p>
                  {item.holiday.description && (
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-[#587484]">
                      {item.holiday.description}
                    </p>
                  )}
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
