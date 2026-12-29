"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Check, Loader2, MapPin, Plus, X } from "lucide-react";
import { addStateOptionalHolidayAction } from "@/app/(workspace)/holidays/actions";
import {
  formatDayOfWeek,
  formatShortDate,
} from "@/lib/holidays/date-utils";
import type { HolidaySeedEntry } from "@/lib/holidays/indian-holidays-dataset";
import { getStateOptionalHolidaysForYear } from "@/lib/holidays/state-holidays-catalog";
import {
  HOLIDAY_CATEGORY_META,
  INDIA_STATES,
  INDIA_UNION_TERRITORIES,
  type HolidayRecord,
} from "@/lib/holidays/types";

interface StateHolidaysModalProps {
  isOpen: boolean;
  year: number;
  existingHolidays: HolidayRecord[];
  canManage: boolean;
  onClose: () => void;
  onHolidayAdded: (holiday: HolidayRecord, message: string) => void;
}

export function StateHolidaysModal({
  isOpen,
  year,
  existingHolidays,
  canManage,
  onClose,
  onHolidayAdded,
}: StateHolidaysModalProps) {
  const [selectedState, setSelectedState] = useState<string>("All India");
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPending, onClose]);

  const catalogEntries = useMemo(
    () => getStateOptionalHolidaysForYear(selectedState, year),
    [selectedState, year],
  );

  const existingKeys = useMemo(
    () =>
      new Set(
        existingHolidays.map(
          (h) => `${h.holiday_date}::${h.name.trim().toLowerCase()}`,
        ),
      ),
    [existingHolidays],
  );

  if (!isOpen) return null;

  const handleAdd = (entry: HolidaySeedEntry) => {
    if (!canManage || isPending) return;
    const key = `${entry.holiday_date}::${entry.name.toLowerCase()}`;
    setAddingKey(key);
    setErrorMessage(null);

    startTransition(async () => {
      const result = await addStateOptionalHolidayAction(entry);
      setAddingKey(null);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      if (result.holiday) {
        onHolidayAdded(
          result.holiday,
          result.success ?? `Added "${entry.name}" to your calendar.`,
        );
      }
    });
  };

  return (
    <div
      aria-labelledby="state-holidays-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/32 p-4 backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
      role="dialog"
    >
      <div className="shl-modal-enter flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/94 shadow-[0_32px_85px_-24px_rgba(15,23,42,0.42)] ring-1 ring-slate-900/[0.06] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6] via-white to-[#A6DDE0]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-2xl border border-sky-400/25 bg-white text-sky-700 shadow-xs"
            >
              <MapPin size={18} strokeWidth={1.9} />
            </span>
            <div>
              <h2
                className="text-lg font-semibold tracking-[-0.025em] text-[#151925]"
                id="state-holidays-title"
              >
                State &amp; UT Optional Holidays ({year})
              </h2>
              <p className="mt-0.5 text-xs text-[#646b7c]">
                Browse regional observances across all Indian states and union
                territories and optionally add them to your calendar.
              </p>
            </div>
          </div>

          <button
            aria-label="Close state holidays explorer"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-900/[0.08] bg-white text-[#5d6475] transition hover:text-[#181b25]"
            onClick={onClose}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        {/* State Selector Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/[0.06] bg-white/75 px-6 py-3.5">
          <label className="flex flex-1 items-center gap-2.5 text-xs font-semibold text-[#394050]">
            <span>Select State / UT</span>
            <select
              aria-label="Select Indian state or union territory"
              className="h-9 flex-1 rounded-xl border border-[#A6DDE0]/75 bg-white px-3 text-xs font-semibold text-[#111D2D] outline-none focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
              onChange={(event) => setSelectedState(event.target.value)}
              value={selectedState}
            >
              <option value="All India">All States &amp; Union Territories</option>
              <optgroup label="States">
                {INDIA_STATES.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Union Territories">
                {INDIA_UNION_TERRITORIES.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <span className="rounded-full border border-slate-900/[0.08] bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#4c5364]">
            {catalogEntries.length}{" "}
            {catalogEntries.length === 1 ? "observance" : "observances"}
          </span>
        </div>

        {errorMessage && (
          <div className="mx-6 mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
            {errorMessage}
          </div>
        )}

        {/* Catalog List */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {catalogEntries.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#70778a]">
              No curated regional observances listed for {selectedState} in{" "}
              {year}. You can add any custom state holiday via Add Holiday.
            </p>
          ) : (
            <ul className="divide-y divide-slate-900/[0.05]">
              {catalogEntries.map((entry) => {
                const key = `${entry.holiday_date}::${entry.name.toLowerCase()}`;
                const alreadyAdded = existingKeys.has(key);
                const isAddingThis = isPending && addingKey === key;
                const catMeta = HOLIDAY_CATEGORY_META[entry.category];

                return (
                  <li
                    className="flex flex-col gap-2.5 rounded-2xl px-3 py-3 transition hover:bg-slate-50/90 sm:flex-row sm:items-center sm:justify-between"
                    key={`${entry.region}-${key}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-[#151925]">
                          {entry.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-slate-900/[0.07] bg-slate-900/[0.03] px-2 py-0.5 text-[10px] font-medium text-[#555c6e]">
                          <MapPin size={9} />
                          {entry.region}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#646b7c]">
                        {formatShortDate(entry.holiday_date)} ·{" "}
                        {formatDayOfWeek(entry.holiday_date)}
                      </p>
                      <p className="mt-1 text-[11px] leading-4 text-[#747b8c]">
                        {entry.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {alreadyAdded ? (
                        <span className="inline-flex h-8 items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-800">
                          <Check size={13} />
                          Added
                        </span>
                      ) : canManage ? (
                        <button
                          className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#286B85]/30 bg-white px-3 text-xs font-semibold text-[#193B54] shadow-xs transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] disabled:opacity-50"
                          disabled={isPending}
                          onClick={() => handleAdd(entry)}
                          type="button"
                        >
                          {isAddingThis ? (
                            <Loader2 className="animate-spin" size={12} />
                          ) : (
                            <Plus size={13} />
                          )}
                          <span>Add optional</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#7c8396]">
                          Regional optional
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-900/[0.06] bg-slate-50/75 px-6 py-3.5">
          <button
            className="inline-flex h-9 items-center rounded-xl border border-slate-900/[0.1] bg-white px-4 text-xs font-semibold text-[#232836] shadow-xs transition hover:bg-slate-50"
            onClick={onClose}
            type="button"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
