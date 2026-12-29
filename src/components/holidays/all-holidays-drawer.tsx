"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarOff,
  Clock,
  Eye,
  MapPin,
  Pencil,
  Repeat,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  formatDayOfWeek,
  formatShortDate,
} from "@/lib/holidays/date-utils";
import {
  HOLIDAY_CATEGORIES,
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  type HolidayCategory,
  type HolidayOccurrence,
} from "@/lib/holidays/types";

interface AllHolidaysDrawerProps {
  isOpen: boolean;
  year: number;
  occurrences: HolidayOccurrence[];
  canManage: boolean;
  onClose: () => void;
  onSelectOccurrence: (occurrence: HolidayOccurrence) => void;
  onEditOccurrence: (occurrence: HolidayOccurrence) => void;
  onDeleteOccurrence: (occurrence: HolidayOccurrence) => void;
}

export function AllHolidaysDrawer({
  isOpen,
  year,
  occurrences,
  canManage,
  onClose,
  onSelectOccurrence,
  onEditOccurrence,
  onDeleteOccurrence,
}: AllHolidaysDrawerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | HolidayCategory>("all");

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return occurrences.filter((item) => {
      if (category !== "all" && item.holiday.category !== category) return false;
      if (
        needle &&
        !item.holiday.name.toLowerCase().includes(needle) &&
        !(item.holiday.region ?? "").toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [category, occurrences, query]);

  if (!isOpen) return null;

  return (
    <div
      aria-labelledby="all-holidays-drawer-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/32 backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
    >
      <div className="shl-modal-enter flex h-full w-full max-w-2xl flex-col border-l border-white/85 bg-white/94 shadow-[0_0_80px_-20px_rgba(15,23,42,0.45)] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6] via-white/95 to-[#A6DDE0]/30 px-6 py-5">
          <div>
            <h2
              className="text-lg font-semibold tracking-[-0.025em] text-[#151925]"
              id="all-holidays-drawer-title"
            >
              All Holidays — {year}
            </h2>
            <p className="mt-0.5 text-xs text-[#646b7c]">
              Complete searchable schedule ({filtered.length} of{" "}
              {occurrences.length} shown)
            </p>
          </div>
          <button
            aria-label="Close holiday directory"
            className="flex size-8 items-center justify-center rounded-full border border-slate-900/[0.08] bg-white text-[#5d6475] transition hover:text-[#181b25]"
            onClick={onClose}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-3 border-b border-slate-900/[0.06] bg-white/75 px-6 py-4">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7b8294]"
              size={15}
            />
            <input
              aria-label="Search all holidays"
              autoFocus
              className="h-10 w-full rounded-xl border border-[#A6DDE0]/75 bg-white pl-10 pr-9 text-sm text-[#111D2D] placeholder:text-[#6b8794] focus:border-[#286B85] focus:outline-none focus:ring-4 focus:ring-[#4AA7B6]/20"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by holiday name or state…"
              type="search"
              value={query}
            />
            {query && (
              <button
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[#7b8294] hover:bg-slate-100"
                onClick={() => setQuery("")}
                type="button"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              className={`h-7 rounded-lg px-2.5 text-xs font-semibold transition ${
                category === "all"
                  ? "bg-gradient-to-b from-[#286B85] to-[#193B54] text-white"
                  : "border border-slate-900/[0.08] bg-white text-[#555c6e] hover:text-[#181b25]"
              }`}
              onClick={() => setCategory("all")}
              type="button"
            >
              All
            </button>
            {HOLIDAY_CATEGORIES.map((cat) => {
              const meta = HOLIDAY_CATEGORY_META[cat];
              return (
                <button
                  className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
                    category === cat
                      ? "bg-gradient-to-b from-[#286B85] to-[#193B54] text-white"
                      : "border border-slate-900/[0.08] bg-white text-[#555c6e] hover:text-[#181b25]"
                  }`}
                  key={cat}
                  onClick={() => setCategory(cat)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      category === cat ? "bg-white" : meta.dotClass
                    }`}
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable List */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CalendarOff size={22} className="text-[#8890a2]" />
              <p className="mt-3 text-sm font-semibold text-[#232836]">
                No matching holidays
              </p>
              <p className="mt-1 text-xs text-[#747b8c]">
                Try clearing your search or selecting another category.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-900/[0.05]">
              {filtered.map((occ) => {
                const { holiday, occurrenceDate } = occ;
                const catMeta = HOLIDAY_CATEGORY_META[holiday.category];
                const policyMeta = HOLIDAY_POLICY_META[holiday.holiday_type];

                return (
                  <li
                    className="flex flex-col gap-2.5 rounded-2xl px-3 py-3 transition hover:bg-slate-50/90 sm:flex-row sm:items-center sm:justify-between"
                    key={`${holiday.id}-${occurrenceDate}`}
                  >
                    <button
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        onClose();
                        onSelectOccurrence(occ);
                      }}
                      type="button"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-[#151925]">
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
                            Annual
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#646b7c]">
                        <span>
                          {formatShortDate(occurrenceDate)} ·{" "}
                          {formatDayOfWeek(occurrenceDate)}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin size={10} />
                          {holiday.region ?? "All India"}
                        </span>
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        aria-label={`View ${holiday.name}`}
                        className="flex size-8 items-center justify-center rounded-xl border border-slate-900/[0.08] bg-white text-[#555c6e] transition hover:text-[#151925]"
                        onClick={() => {
                          onClose();
                          onSelectOccurrence(occ);
                        }}
                        type="button"
                      >
                        <Eye size={13} />
                      </button>
                      {canManage && (
                        <>
                          <button
                            aria-label={`Edit ${holiday.name}`}
                            className="flex size-8 items-center justify-center rounded-xl border border-[#A6DDE0]/70 bg-white text-[#286B85] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                            onClick={() => {
                              onClose();
                              onEditOccurrence(occ);
                            }}
                            type="button"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            aria-label={`Delete ${holiday.name}`}
                            className="flex size-8 items-center justify-center rounded-xl border border-slate-900/[0.08] bg-white text-[#646b7c] transition hover:border-red-300 hover:text-red-700"
                            onClick={() => {
                              onClose();
                              onDeleteOccurrence(occ);
                            }}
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
      </div>
    </div>
  );
}
