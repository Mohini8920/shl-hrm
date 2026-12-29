"use client";

import { useState } from "react";
import {
  CalendarOff,
  Clock,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  formatDayOfWeek,
  formatReadableDate,
  formatShortDate,
  getMonthName,
  WEEKDAY_SHORT_LABELS,
} from "@/lib/holidays/date-utils";
import {
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  type CalendarCell,
  type HolidayOccurrence,
} from "@/lib/holidays/types";
import { CalendarDay } from "./calendar-day";
import type { CalendarDisplayMode } from "./calendar-header";

interface CalendarGridProps {
  transitionKey: string;
  year: number;
  month: number;
  displayMode: CalendarDisplayMode;
  cells: CalendarCell[];
  monthOccurrences: HolidayOccurrence[];
  occurrencesByDate: Map<string, HolidayOccurrence[]>;
  canManage: boolean;
  onSelectOccurrence: (occurrence: HolidayOccurrence) => void;
  onEditOccurrence: (occurrence: HolidayOccurrence) => void;
  onDeleteOccurrence: (occurrence: HolidayOccurrence) => void;
  onAddOnDate: (isoDate: string) => void;
}

export function CalendarGrid({
  transitionKey,
  year,
  month,
  displayMode,
  cells,
  monthOccurrences,
  occurrencesByDate,
  canManage,
  onSelectOccurrence,
  onEditOccurrence,
  onDeleteOccurrence,
  onAddOnDate,
}: CalendarGridProps) {
  const [selectedMobileDate, setSelectedMobileDate] = useState<string | null>(
    null,
  );

  // List View Mode (great for mobile & rapid HR scanning)
  if (displayMode === "list") {
    const monthName = getMonthName(month);
    return (
      <div className="shl-month-fade p-4 sm:p-6" key={`list-${transitionKey}`}>
        {monthOccurrences.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-900/[0.09] bg-white/50 px-6 py-14 text-center">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-2xl border border-slate-900/[0.06] bg-white text-[#848b9c] shadow-xs"
            >
              <CalendarOff size={20} strokeWidth={1.7} />
            </span>
            <p className="mt-4 text-sm font-semibold text-[#151925]">
              No holidays in {monthName} {year}
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-[#6d7487]">
              Switch months, clear active filters, or add a holiday for{" "}
              {monthName}.
            </p>
            {canManage && (
              <button
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-4 text-xs font-semibold text-white shadow-xs transition hover:from-[#307c99] hover:to-[#1d4563]"
                onClick={() =>
                  onAddOnDate(
                    `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01`,
                  )
                }
                type="button"
              >
                <Plus size={14} />
                Add Holiday
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-900/[0.05]">
            {monthOccurrences.map((occ) => {
              const { holiday, occurrenceDate } = occ;
              const catMeta = HOLIDAY_CATEGORY_META[holiday.category];
              const policyMeta = HOLIDAY_POLICY_META[holiday.holiday_type];

              return (
                <li
                  className="flex flex-col gap-3 rounded-2xl px-3 py-3.5 transition hover:bg-white/90 sm:flex-row sm:items-center sm:justify-between"
                  key={`listview-${holiday.id}-${occurrenceDate}`}
                >
                  <button
                    className="flex min-w-0 flex-1 items-start gap-3.5 text-left sm:items-center"
                    onClick={() => onSelectOccurrence(occ)}
                    type="button"
                  >
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border border-white bg-gradient-to-b from-white to-slate-50 shadow-xs ring-1 ring-slate-900/[0.06]">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#747b8c]">
                        {formatShortDate(occurrenceDate).slice(0, 3)}
                      </span>
                      <span className="text-base font-semibold leading-tight tabular-nums text-[#151925]">
                        {occurrenceDate.slice(8, 10)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-[#151925]">
                          {holiday.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${policyMeta.badgeClass}`}
                        >
                          {policyMeta.shortLabel}
                        </span>
                        {holiday.is_official && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
                            <ShieldCheck size={10} />
                            Official
                          </span>
                        )}
                        {holiday.is_half_day && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-800">
                            <Clock size={10} />
                            Half-day
                          </span>
                        )}
                        {holiday.is_recurring && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-[#286B85]">
                            <Repeat size={10} />
                            Yearly
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#646b7c]">
                        <span>
                          {formatDayOfWeek(occurrenceDate)} ·{" "}
                          {formatShortDate(occurrenceDate)}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin size={10} />
                          {holiday.region ?? "All India"}
                        </span>
                      </p>
                    </div>
                  </button>

                  <div className="shl-no-print flex shrink-0 items-center justify-end gap-1.5">
                    <button
                      aria-label={`View ${holiday.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-900/[0.08] bg-white px-2.5 text-xs font-medium text-[#4c5364] transition hover:text-[#151925]"
                      onClick={() => onSelectOccurrence(occ)}
                      type="button"
                    >
                      <Eye size={13} />
                      <span>Details</span>
                    </button>
                    {canManage && (
                      <>
                        <button
                          aria-label={`Edit ${holiday.name}`}
                          className="flex size-8 items-center justify-center rounded-xl border border-[#A6DDE0]/70 bg-white text-[#286B85] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                          onClick={() => onEditOccurrence(occ)}
                          type="button"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          aria-label={`Delete ${holiday.name}`}
                          className="flex size-8 items-center justify-center rounded-xl border border-slate-900/[0.08] bg-white text-[#646b7c] transition hover:border-red-300 hover:text-red-700"
                          onClick={() => onDeleteOccurrence(occ)}
                          type="button"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  const activeMobileDate =
    selectedMobileDate &&
    cells.some((c) => c.isoDate === selectedMobileDate && c.isCurrentMonth)
      ? selectedMobileDate
      : null;
  const activeMobileOccurrences = activeMobileDate
    ? occurrencesByDate.get(activeMobileDate) ?? []
    : [];

  return (
    <div
      aria-label="Monthly holiday calendar"
      className="p-3 sm:p-5"
      role="grid"
    >
      {/* Weekday Header Row */}
      <div className="mb-2.5 grid grid-cols-7 gap-1 sm:gap-2" role="row">
        {WEEKDAY_SHORT_LABELS.map((dayLabel, index) => {
          const isWeekend = index === 0 || index === 6;
          return (
            <div
              className={`rounded-xl py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.09em] sm:text-[11px] ${
                isWeekend
                  ? "bg-[#A6DDE0]/25 text-[#286B85]"
                  : "text-[#193B54]"
              }`}
              key={dayLabel}
              role="columnheader"
            >
              {dayLabel}
            </div>
          );
        })}
      </div>

      {/* Calendar Date Cells with Smooth Month Transition */}
      <div
        className="shl-month-fade grid grid-cols-7 gap-1 sm:gap-2"
        key={transitionKey}
        role="rowgroup"
      >
        {cells.map((cell, index) => (
          <CalendarDay
            canManage={canManage}
            cell={cell}
            columnIndex={index % 7}
            isMobileSelected={activeMobileDate === cell.isoDate}
            key={cell.isoDate}
            occurrences={occurrencesByDate.get(cell.isoDate) ?? []}
            onAddOnDate={onAddOnDate}
            onSelectMobileDate={setSelectedMobileDate}
            onSelectOccurrence={onSelectOccurrence}
          />
        ))}
      </div>

      {/* Mobile Selected-Day Detail Tray (shown cleanly under compact grid on mobile) */}
      {activeMobileDate && (
        <div className="shl-no-print mt-3 rounded-2xl border border-[#A6DDE0]/75 bg-[#EAF9F6]/80 p-3.5 shadow-xs sm:hidden">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#151925]">
                {formatReadableDate(activeMobileDate)}
              </p>
              <p className="text-[11px] text-[#6d7487]">
                {formatDayOfWeek(activeMobileDate)}
              </p>
            </div>
            {canManage && (
              <button
                className="inline-flex h-8 items-center gap-1 rounded-xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-3 text-xs font-semibold text-white"
                onClick={() => onAddOnDate(activeMobileDate)}
                type="button"
              >
                <Plus size={12} />
                Add
              </button>
            )}
          </div>

          {activeMobileOccurrences.length === 0 ? (
            <p className="mt-2.5 text-xs text-[#70778a]">
              No holidays scheduled on this date.
            </p>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {activeMobileOccurrences.map((occ) => {
                const meta = HOLIDAY_CATEGORY_META[occ.holiday.category];
                return (
                  <button
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-900/[0.06] bg-slate-50/80 px-3 py-2 text-left"
                    key={`mob-${occ.holiday.id}-${occ.occurrenceDate}`}
                    onClick={() => onSelectOccurrence(occ)}
                    type="button"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#151925]">
                        {occ.holiday.name}
                      </p>
                      <p className="text-[10px] text-[#646b7c]">
                        {meta.fullLabel} · {occ.holiday.region ?? "All India"}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-[#286B85]">
                      Details
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
