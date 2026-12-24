"use client";

import { useActionState } from "react";
import { ChevronDown } from "lucide-react";
import { saveHrmSettings, type SettingsState } from "./actions";

const initialState: SettingsState = {};

export function SettingsForm({
  timezone,
  hoursPerDay,
  leaveYearStartMonth,
  timezones,
  canManage,
}: {
  timezone: string;
  hoursPerDay: number;
  leaveYearStartMonth: number;
  timezones: string[];
  canManage: boolean;
}) {
  const [state, action, pending] = useActionState(saveHrmSettings, initialState);

  if (!canManage) {
    return (
      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-medium text-[#858a97]">Organization timezone</dt>
          <dd className="mt-1 font-medium text-[#30333e]">{timezone}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#858a97]">Standard hours per workday</dt>
          <dd className="mt-1 font-medium text-[#30333e]">{hoursPerDay} hrs</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#858a97]">Leave year starts in</dt>
          <dd className="mt-1 font-medium text-[#30333e]">
            {new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2024, leaveYearStartMonth - 1, 1))}
          </dd>
        </div>
      </dl>
    );
  }

  return (
    <form action={action} className="mt-5 space-y-6">
      <div className="grid gap-5 sm:grid-cols-3">
        <label className="block text-xs font-medium text-[#555b68]">
          Organization timezone
          <div className="relative mt-1.5">
            <select
              className="h-10 w-full appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-9 pl-3 text-sm leading-[38px] text-[#30333e] outline-none transition focus:border-[#7774e5]"
              defaultValue={timezone}
              name="timezone"
            >
              {timezones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#858a97]"
              size={15}
            />
          </div>
          <span className="mt-1.5 block text-[11px] font-normal text-[#858a97]">
            Used for dashboard metrics and holiday calendar dates.
          </span>
        </label>

        <label className="block text-xs font-medium text-[#555b68]">
          Standard hours per workday
          <input
            className="mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm text-[#30333e] outline-none transition focus:border-[#7774e5]"
            defaultValue={hoursPerDay}
            max="24"
            min="1"
            name="hours_per_day"
            required
            step="0.25"
            type="number"
          />
          <span className="mt-1.5 block text-[11px] font-normal text-[#858a97]">
            Baseline daily working hours for attendance tracking.
          </span>
        </label>

        <label className="block text-xs font-medium text-[#555b68]">
          Leave year starts in
          <div className="relative mt-1.5">
            <select
              className="h-10 w-full appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-9 pl-3 text-sm leading-[38px] text-[#30333e] outline-none transition focus:border-[#7774e5]"
              defaultValue={leaveYearStartMonth}
              name="leave_year_start_month"
            >
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2024, index, 1))}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#858a97]"
              size={15}
            />
          </div>
          <span className="mt-1.5 block text-[11px] font-normal text-[#858a97]">
            Starting month for the annual leave cycle.
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f1f4] pt-4">
        <div className="min-h-5">
          {state.error && (
            <p aria-live="polite" className="text-xs font-medium text-red-700" role="alert">
              {state.error}
            </p>
          )}
          {state.success && (
            <p aria-live="polite" className="text-xs font-medium text-emerald-700" role="status">
              {state.success}
            </p>
          )}
        </div>
        <button
          className="h-9 rounded-lg bg-[#514ed5] px-4 text-xs font-semibold text-white transition hover:bg-[#403bb3] disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending ? "Saving…" : "Save preferences"}
        </button>
      </div>
    </form>
  );
}
