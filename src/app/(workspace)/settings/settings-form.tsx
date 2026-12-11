"use client";

import { useActionState } from "react";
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
      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-[#858a97]">Organization timezone</dt>
          <dd className="mt-1 text-[#30333e]">{timezone}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#858a97]">Standard hours per workday</dt>
          <dd className="mt-1 text-[#30333e]">{hoursPerDay}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#858a97]">Leave year starts in</dt>
          <dd className="mt-1 text-[#30333e]">
            {new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2024, leaveYearStartMonth - 1, 1))}
          </dd>
        </div>
      </dl>
    );
  }

  return (
    <form action={action} className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-medium text-[#555b68]">
        Organization timezone
        <select className="mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm" defaultValue={timezone} name="timezone">
          {timezones.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
        </select>
      </label>
      <label className="text-xs font-medium text-[#555b68]">
        Standard hours per workday
        <input className="mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] px-3 text-sm" defaultValue={hoursPerDay} max="24" min="1" name="hours_per_day" required step="0.25" type="number" />
      </label>
      <label className="text-xs font-medium text-[#555b68]">
        Leave year starts in
        <select className="mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm" defaultValue={leaveYearStartMonth} name="leave_year_start_month">
          {Array.from({ length: 12 }, (_, index) => (
            <option key={index + 1} value={index + 1}>
              {new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2024, index, 1))}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end">
        <div>
          {state.error && <p aria-live="polite" className="mb-2 text-xs text-red-700" role="alert">{state.error}</p>}
          {state.success && <p aria-live="polite" className="mb-2 text-xs text-emerald-700" role="status">{state.success}</p>}
          <button className="h-9 rounded-lg bg-[#514ed5] px-4 text-xs font-semibold text-white hover:bg-[#403bb3] disabled:opacity-60" disabled={pending} type="submit">
            {pending ? "Saving…" : "Save preferences"}
          </button>
        </div>
      </div>
    </form>
  );
}
