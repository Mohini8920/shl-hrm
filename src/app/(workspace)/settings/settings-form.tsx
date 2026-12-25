"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  EyeOff,
  KeyRound,
  Lock,
  SlidersHorizontal,
  UserCog,
} from "lucide-react";
import type { HrmPreferencesPayload } from "@/lib/hrm/settings";
import { saveHrmSettings, type SettingsState } from "./actions";

const initialState: SettingsState = {};

type TabKey =
  | "general"
  | "user"
  | "attendance"
  | "task_performance"
  | "security"
  | "privacy"
  | "notifications";

const tabs: { key: TabKey; label: string; icon: typeof SlidersHorizontal }[] = [
  { key: "general", label: "General", icon: SlidersHorizontal },
  { key: "user", label: "User", icon: UserCog },
  { key: "attendance", label: "Attendance", icon: CalendarClock },
  { key: "task_performance", label: "Task & Performance", icon: ClipboardList },
  { key: "security", label: "Security", icon: Lock },
  { key: "privacy", label: "Privacy", icon: EyeOff },
  { key: "notifications", label: "Notification", icon: Bell },
];

const selectClass =
  "h-10 w-full appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-9 pl-3 text-sm leading-[38px] text-[#30333e] outline-none transition focus:border-[#7774e5]";
const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm text-[#30333e] outline-none transition focus:border-[#7774e5]";

function SelectField({
  label,
  name,
  defaultValue,
  helper,
  disabled,
  children,
}: {
  label: string;
  name: string;
  defaultValue: string | number;
  helper?: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-medium text-[#555b68]">
      {label}
      <div className="relative mt-1.5">
        <select className={selectClass} defaultValue={defaultValue} disabled={disabled} name={name}>
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#858a97]"
          size={15}
        />
      </div>
      {helper && <span className="mt-1.5 block text-[11px] font-normal text-[#858a97]">{helper}</span>}
    </label>
  );
}

function ToggleRow({
  name,
  label,
  description,
  defaultChecked,
  disabled,
}: {
  name: string;
  label: string;
  description: string;
  defaultChecked: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-lg border border-[#eceef2] bg-[#fafbfc] p-3.5">
      <div>
        <p className="text-xs font-semibold text-[#181b22]">{label}</p>
        <p className="mt-0.5 text-[11px] text-[#7b808d]">{description}</p>
      </div>
      <input
        className="mt-0.5 size-4 shrink-0 accent-[#514ed5]"
        defaultChecked={defaultChecked}
        disabled={disabled}
        name={name}
        type="checkbox"
      />
    </label>
  );
}

export function SettingsForm({
  timezone,
  hoursPerDay,
  leaveYearStartMonth,
  timezones,
  canManage,
  preferences,
  userEmail,
  userRole,
}: {
  timezone: string;
  hoursPerDay: number;
  leaveYearStartMonth: number;
  timezones: string[];
  canManage: boolean;
  preferences: HrmPreferencesPayload;
  userEmail: string;
  userRole: string;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("general");
  const [state, action, pending] = useActionState(saveHrmSettings, initialState);

  return (
    <section className="rounded-xl border border-[#e8eaf0] bg-white">
      {/* Section Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-[#f0f1f4] px-4 py-3 sm:px-6" role="tablist">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              aria-selected={active}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                active
                  ? "bg-[#f3f2ff] font-semibold text-[#514ed5]"
                  : "text-[#646a78] hover:bg-[#f6f7f9] hover:text-[#181b22]"
              }`}
              key={key}
              onClick={() => setActiveTab(key)}
              role="tab"
              type="button"
            >
              <Icon size={14} />
              {label}
            </button>
          );
        })}
      </div>

      <form action={action} className="p-5 sm:p-6">
        {/* 1. General */}
        <div className={activeTab === "general" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">Organization preferences</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Core defaults used across Dashboard, Leaves, and Holidays.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <SelectField
              defaultValue={timezone}
              disabled={!canManage}
              helper="Used for dashboard metrics and holiday calendar dates."
              label="Organization timezone"
              name="timezone"
            >
              {timezones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </SelectField>

            <label className="block text-xs font-medium text-[#555b68]">
              Standard hours per workday
              <input
                className={inputClass}
                defaultValue={hoursPerDay}
                disabled={!canManage}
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

            <SelectField
              defaultValue={leaveYearStartMonth}
              disabled={!canManage}
              helper="Starting month for the annual leave cycle."
              label="Leave year starts in"
              name="leave_year_start_month"
            >
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2024, index, 1))}
                </option>
              ))}
            </SelectField>
          </div>
        </div>

        {/* 2. User */}
        <div className={activeTab === "user" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">User settings</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Signed-in profile display and workspace formatting preferences.
            </p>
          </div>
          <div className="grid gap-4 rounded-lg border border-[#eceef2] bg-[#fafbfc] p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-medium text-[#858a97]">Signed-in email</p>
              <p className="mt-0.5 text-sm font-medium text-[#181b22]">{userEmail}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#858a97]">Portal role</p>
              <p className="mt-0.5 text-sm font-medium uppercase text-[#514ed5]">{userRole}</p>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#555b68]">
              Display name
              <input
                className={inputClass}
                defaultValue={preferences.user.display_name}
                disabled={!canManage}
                maxLength={120}
                name="user_display_name"
                type="text"
              />
            </label>
            <SelectField
              defaultValue={preferences.user.date_format}
              disabled={!canManage}
              helper="Default date formatting across HRM tables."
              label="Preferred date format"
              name="user_date_format"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </SelectField>
          </div>
          <ToggleRow
            defaultChecked={preferences.user.compact_sidebar}
            description="Use denser vertical spacing for sidebar navigation items."
            disabled={!canManage}
            label="Compact sidebar mode"
            name="user_compact_sidebar"
          />
        </div>

        {/* 3. Attendance */}
        <div className={activeTab === "attendance" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">Attendance settings</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Configure workweek schedule, shift timings, and late check-in grace period.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              defaultValue={preferences.attendance.workweek}
              disabled={!canManage}
              label="Standard workweek"
              name="attendance_workweek"
            >
              <option value="mon_fri">Monday – Friday (5 days)</option>
              <option value="mon_sat">Monday – Saturday (6 days)</option>
            </SelectField>

            <label className="block text-xs font-medium text-[#555b68]">
              Late grace period (minutes)
              <input
                className={inputClass}
                defaultValue={preferences.attendance.late_grace_minutes}
                disabled={!canManage}
                max="180"
                min="0"
                name="attendance_late_grace_minutes"
                type="number"
              />
            </label>

            <label className="block text-xs font-medium text-[#555b68]">
              Shift start time
              <input
                className={inputClass}
                defaultValue={preferences.attendance.shift_start}
                disabled={!canManage}
                name="attendance_shift_start"
                type="time"
              />
            </label>

            <label className="block text-xs font-medium text-[#555b68]">
              Shift end time
              <input
                className={inputClass}
                defaultValue={preferences.attendance.shift_end}
                disabled={!canManage}
                name="attendance_shift_end"
                type="time"
              />
            </label>
          </div>
          <ToggleRow
            defaultChecked={preferences.attendance.allow_self_checkin}
            description="Allow employees to record daily check-in and check-out times."
            disabled={!canManage}
            label="Enable daily check-in / check-out tracking"
            name="attendance_allow_self_checkin"
          />
        </div>

        {/* 4. Task & Performance */}
        <div className={activeTab === "task_performance" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">Task & performance settings</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Defaults for task assignments and periodic performance review cycles.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              defaultValue={preferences.task_performance.default_task_priority}
              disabled={!canManage}
              label="Default task priority"
              name="tp_default_priority"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </SelectField>

            <SelectField
              defaultValue={preferences.task_performance.review_cycle}
              disabled={!canManage}
              label="Performance review cycle"
              name="tp_review_cycle"
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="annual">Annual</option>
            </SelectField>
          </div>
          <div className="space-y-3">
            <ToggleRow
              defaultChecked={preferences.task_performance.allow_self_review}
              description="Include employee self-evaluation step during performance reviews."
              disabled={!canManage}
              label="Enable employee self-reviews"
              name="tp_allow_self_review"
            />
            <ToggleRow
              defaultChecked={preferences.task_performance.overdue_task_reminders}
              description="Flag overdue tasks for managers in task management."
              disabled={!canManage}
              label="Overdue task reminders"
              name="tp_overdue_task_reminders"
            />
          </div>
        </div>

        {/* 5. Security */}
        <div className={activeTab === "security" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">Security settings</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Session controls, password policy, and account credentials.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#555b68]">
              Session timeout (minutes)
              <input
                className={inputClass}
                defaultValue={preferences.security.session_timeout_minutes}
                disabled={!canManage}
                max="1440"
                min="15"
                name="security_session_timeout"
                type="number"
              />
              <span className="mt-1.5 block text-[11px] font-normal text-[#858a97]">
                Recommended: 480 minutes (8 hours).
              </span>
            </label>

            <div className="flex items-center justify-between rounded-lg border border-[#eceef2] bg-[#fafbfc] p-4">
              <div>
                <p className="text-xs font-semibold text-[#181b22]">Account password</p>
                <p className="mt-0.5 text-[11px] text-[#7b808d]">Update your signed-in password.</p>
              </div>
              <Link
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e4e6ec] bg-white px-3 text-xs font-semibold text-[#514ed5] hover:bg-[#f3f2ff]"
                href="/reset-password"
              >
                <KeyRound size={13} /> Reset password
              </Link>
            </div>
          </div>
          <div className="space-y-3">
            <ToggleRow
              defaultChecked={preferences.security.require_strong_passwords}
              description="Require uppercase, lowercase, numbers, and symbols for HR/Admin passwords."
              disabled={!canManage}
              label="Enforce strong password policy"
              name="security_require_strong_passwords"
            />
            <ToggleRow
              defaultChecked={preferences.security.audit_login_activity}
              description="Track sign-in timestamps and role access events."
              disabled={!canManage}
              label="Audit login activity"
              name="security_audit_login_activity"
            />
          </div>
        </div>

        {/* 6. Privacy */}
        <div className={activeTab === "privacy" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">Privacy settings</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Control who can view employee contact details and sensitive HR documents.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              defaultValue={preferences.privacy.contact_visibility}
              disabled={!canManage}
              label="Employee contact visibility"
              name="privacy_contact_visibility"
            >
              <option value="admin_hr">Admin & HR only</option>
              <option value="managers">Admin, HR & Managers</option>
              <option value="all_staff">All organization members</option>
            </SelectField>

            <SelectField
              defaultValue={preferences.privacy.document_access}
              disabled={!canManage}
              label="Document vault access"
              name="privacy_document_access"
            >
              <option value="admin_hr">Admin & HR only</option>
              <option value="managers">Admin, HR & Department Managers</option>
            </SelectField>
          </div>
          <ToggleRow
            defaultChecked={preferences.privacy.mask_sensitive_ids}
            description="Mask sensitive government/tax identifiers in summary views."
            disabled={!canManage}
            label="Mask sensitive IDs in directory tables"
            name="privacy_mask_sensitive_ids"
          />
        </div>

        {/* 7. Notifications */}
        <div className={activeTab === "notifications" ? "block space-y-5" : "hidden"}>
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">Notification settings</h2>
            <p className="mt-1 text-xs text-[#7b808d]">
              Choose which HRM events trigger notifications and how often digests are sent.
            </p>
          </div>
          <div className="max-w-xs">
            <SelectField
              defaultValue={preferences.notifications.digest_frequency}
              disabled={!canManage}
              label="Notification frequency"
              name="notif_digest_frequency"
            >
              <option value="instant">Instant</option>
              <option value="daily">Daily summary</option>
              <option value="weekly">Weekly digest</option>
            </SelectField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleRow
              defaultChecked={preferences.notifications.leave_requests}
              description="Notify HR when leave requests are submitted or reviewed."
              disabled={!canManage}
              label="Leave request alerts"
              name="notif_leave_requests"
            />
            <ToggleRow
              defaultChecked={preferences.notifications.attendance_alerts}
              description="Notify on missed check-ins or late arrivals."
              disabled={!canManage}
              label="Attendance alerts"
              name="notif_attendance_alerts"
            />
            <ToggleRow
              defaultChecked={preferences.notifications.task_assignments}
              description="Notify assignees when new tasks are created or updated."
              disabled={!canManage}
              label="Task assignment alerts"
              name="notif_task_assignments"
            />
            <ToggleRow
              defaultChecked={preferences.notifications.performance_reviews}
              description="Send reminders for upcoming performance review deadlines."
              disabled={!canManage}
              label="Performance review reminders"
              name="notif_performance_reviews"
            />
            <ToggleRow
              defaultChecked={preferences.notifications.document_expiry_alerts}
              description="Alert HR when employee documents are expiring within 30 days."
              disabled={!canManage}
              label="Document expiry alerts"
              name="notif_document_expiry_alerts"
            />
          </div>
        </div>

        {/* Footer */}
        {canManage && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f1f4] pt-4">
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
        )}
      </form>
    </section>
  );
}
