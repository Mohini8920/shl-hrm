"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Calendar,
  Clock,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Repeat,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toggleOfficialHolidayAction } from "@/app/(workspace)/holidays/actions";
import {
  formatDayOfWeek,
  formatReadableDate,
} from "@/lib/holidays/date-utils";
import {
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  type HolidayOccurrence,
  type HolidayRecord,
} from "@/lib/holidays/types";

interface HolidayDetailsModalProps {
  occurrence: HolidayOccurrence | null;
  canManage: boolean;
  onClose: () => void;
  onEdit: (occurrence: HolidayOccurrence) => void;
  onDelete: (occurrence: HolidayOccurrence) => void;
  onOfficialToggled: (holiday: HolidayRecord, message: string) => void;
}

export function HolidayDetailsModal({
  occurrence,
  canManage,
  onClose,
  onEdit,
  onDelete,
  onOfficialToggled,
}: HolidayDetailsModalProps) {
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [isToggling, startTransition] = useTransition();

  useEffect(() => {
    if (!occurrence) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [occurrence, onClose]);

  if (!occurrence) return null;

  const {
    holiday,
    occurrenceDate,
    isProjectedRecurrence,
    adjustedForNonLeapYear,
  } = occurrence;
  const meta = HOLIDAY_CATEGORY_META[holiday.category];
  const policyMeta = HOLIDAY_POLICY_META[holiday.holiday_type];

  const handleToggleOfficial = () => {
    if (!canManage || isToggling) return;
    setToggleError(null);
    startTransition(async () => {
      const result = await toggleOfficialHolidayAction(
        holiday,
        !holiday.is_official,
      );
      if (result.error) {
        setToggleError(result.error);
        return;
      }
      if (result.holiday) {
        onOfficialToggled(
          result.holiday,
          result.success ?? "Holiday status updated.",
        );
      }
    });
  };

  return (
    <div
      aria-labelledby="holiday-details-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/32 p-4 backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
    >
      <div className="shl-modal-enter w-full max-w-lg overflow-hidden rounded-3xl border border-white/90 bg-white/94 shadow-[0_30px_80px_-22px_rgba(15,23,42,0.4),inset_0_1px_0_rgba(255,255,255,0.96)] ring-1 ring-slate-900/[0.06] backdrop-blur-2xl">
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-4 border-b border-slate-900/[0.06] bg-gradient-to-br ${meta.accentGradient} px-6 py-5`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
              >
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${meta.dotClass}`}
                />
                {meta.fullLabel}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${policyMeta.badgeClass}`}
              >
                {policyMeta.label}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  holiday.is_half_day
                    ? "border border-amber-400/35 bg-amber-500/12 text-amber-900"
                    : "border border-slate-900/[0.08] bg-white/80 text-[#4c5364]"
                }`}
              >
                <Clock size={11} />
                {holiday.is_half_day ? "Half Day" : "Full Day"}
              </span>
            </div>
            <h2
              className="mt-3 text-xl font-semibold tracking-[-0.025em] text-[#151925]"
              id="holiday-details-title"
            >
              {holiday.name}
            </h2>
          </div>

          <button
            aria-label="Close holiday details"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#A6DDE0]/70 bg-white/85 text-[#436070] transition hover:bg-[#EAF9F6] hover:text-[#111D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
            onClick={onClose}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        {/* Details Body */}
        <div className="space-y-4 px-6 py-5">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-900/[0.06] bg-white/85 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7a8193]">
                <Calendar size={12} />
                Date &amp; Weekday
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#151925]">
                {formatReadableDate(occurrenceDate)}
              </dd>
              <p className="mt-0.5 text-xs text-[#646b7c]">
                {formatDayOfWeek(occurrenceDate)}
                {adjustedForNonLeapYear
                  ? " · Observed Feb 28 (non-leap year)"
                  : ""}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-900/[0.06] bg-white/85 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7a8193]">
                <MapPin size={12} />
                Applicable Region
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#151925]">
                {holiday.region ?? "All India"}
              </dd>
              <p className="mt-0.5 text-[11px] text-[#6d7485]">
                {holiday.is_official
                  ? "Applies to all employees"
                  : "Optional / location-specific"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-900/[0.06] bg-white/85 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7a8193]">
                <Tag size={12} />
                Category &amp; Status
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#151925]">
                {meta.fullLabel}
              </dd>
              <p className="mt-0.5 text-[11px] text-[#6d7485]">
                {policyMeta.description}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-900/[0.06] bg-white/85 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7a8193]">
                <Repeat size={12} />
                Recurrence
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#151925]">
                {holiday.is_recurring
                  ? "Fixed annual recurrence"
                  : "Year-specific date"}
              </dd>
              {holiday.is_recurring && isProjectedRecurrence && (
                <p className="mt-0.5 text-[11px] text-[#6d7485]">
                  Repeats every year on this date
                </p>
              )}
            </div>
          </dl>

          <div className="rounded-2xl border border-slate-900/[0.06] bg-white/85 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7a8193]">
              <FileText size={12} />
              Description
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#394050]">
              {holiday.description ??
                "No additional description provided for this holiday."}
            </p>
          </div>

          {canManage && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-900/[0.06] bg-slate-50/80 px-4 py-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 shrink-0 text-emerald-600"
                  size={15}
                />
                <div>
                  <p className="text-xs font-semibold text-[#151925]">
                    Official Company Holiday
                  </p>
                  <p className="text-[11px] text-[#6d7485]">
                    Toggle whether this observance is an official paid day off.
                  </p>
                </div>
              </div>
              <button
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-60 ${
                  holiday.is_official
                    ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-900 hover:bg-emerald-500/20"
                    : "border-slate-900/[0.1] bg-white text-[#394050] hover:bg-slate-50"
                }`}
                disabled={isToggling}
                onClick={handleToggleOfficial}
                type="button"
              >
                {isToggling && <Loader2 className="animate-spin" size={12} />}
                <span>
                  {holiday.is_official ? "Official ✓" : "Mark Official"}
                </span>
              </button>
            </div>
          )}

          {toggleError && (
            <p className="text-xs text-red-700" role="alert">
              {toggleError}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.06] bg-slate-50/75 px-6 py-4">
          {canManage ? (
            <div className="flex items-center gap-2">
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#286B85]/30 bg-white px-3.5 text-xs font-semibold text-[#193B54] shadow-xs transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
                onClick={() => onEdit(occurrence)}
                type="button"
              >
                <Pencil size={13} />
                Edit Holiday
              </button>
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-500/25 bg-white px-3.5 text-xs font-semibold text-red-700 shadow-xs transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
                onClick={() => onDelete(occurrence)}
                type="button"
              >
                <Trash2 size={13} />
                Delete Holiday
              </button>
            </div>
          ) : (
            <span className="text-xs text-[#7a8193]">View-only access</span>
          )}

          <button
            className="inline-flex h-9 items-center rounded-xl border border-[#A6DDE0]/75 bg-white px-4 text-xs font-semibold text-[#111D2D] shadow-xs transition hover:bg-[#EAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286B85]/40"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
