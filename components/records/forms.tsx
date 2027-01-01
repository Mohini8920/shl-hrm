"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";
import type { ModuleDefinition, ModuleField, ModuleKey, SelectOption } from "@/lib/hrm/modules";
import {
  deleteHrmRecord,
  recordAttendanceNow,
  reviewHrmLeave,
  saveHrmRecord,
  type HrmActionState,
} from "@/app/(workspace)/records/actions";

type HrmRow = Record<string, unknown> & { id: string };
type Options = Record<string, SelectOption[]>;
const emptyState: HrmActionState = {};
function ActionMessage({ state }: { state: HrmActionState }) {
  if (state.error) {
    return <p aria-live="polite" className="text-xs text-red-700" role="alert">{state.error}</p>;
  }
  if (state.success) {
    return <p aria-live="polite" className="text-xs text-emerald-700" role="status">{state.success}</p>;
  }
  return null;
}

function fieldValue(record: HrmRow | undefined, field: ModuleField) {
  const value = record?.[field.name];
  if (value === null || value === undefined) return "";
  if (field.kind === "date" && typeof value === "string") return value.slice(0, 10);
  if (field.kind === "time" && typeof value === "string") return value.slice(0, 5);
  return String(value);
}

export function RecordForm({
  module,
  definition,
  options,
  record,
}: {
  module: ModuleKey;
  definition: ModuleDefinition;
  options: Options;
  record?: HrmRow;
}) {
  const [state, action, pending] = useActionState(saveHrmRecord, emptyState);
  return (
    <form action={action} className="record-form space-y-4">
      <input name="module" type="hidden" value={module} />
      {record && <input name="record_id" type="hidden" value={record.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        {definition.fields.map((field) => {
          const value = fieldValue(record, field);
          const common = {
            className: "mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm outline-none focus:border-[#7774e5]",
            defaultValue: value,
            name: field.name,
            required: field.required,
          };
          if (field.kind === "textarea") {
            return (
              <label className="text-xs font-medium text-[#555b68] sm:col-span-2" key={field.name}>
                {field.label}
                <textarea
                  className="mt-1.5 min-h-20 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 py-2 text-sm outline-none focus:border-[#7774e5]"
                  defaultValue={value}
                  maxLength={2000}
                  name={field.name}
                  required={field.required}
                />
              </label>
            );
          }
          if (field.kind === "select") {
            const choices = field.choices ?? (field.optionsKey ? options[field.optionsKey] ?? [] : []);
            return (
              <label className="text-xs font-medium text-[#555b68]" key={field.name}>
                {field.label}
                <select {...common} className={`${common.className} capitalize`}>
                  <option value="">{field.required ? `Select ${field.label.toLowerCase()}` : "Not set"}</option>
                  {choices.map((choice) => (
                    <option key={choice.value} value={choice.value}>{choice.label}</option>
                  ))}
                </select>
              </label>
            );
          }
          return (
            <label className="text-xs font-medium text-[#555b68]" key={field.name}>
              {field.label}
              <input
                {...common}
                autoComplete={field.kind === "email" ? "email" : undefined}
                maxLength={field.kind === "date" ? undefined : 160}
                type={field.kind ?? "text"}
              />
            </label>
          );
        })}
      </div>
      <ActionMessage state={state} />
      <button
        className="h-9 rounded-lg bg-[#514ed5] px-4 text-xs font-semibold text-white hover:bg-[#403bb3] disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving…" : record ? "Save changes" : "Create record"}
      </button>
    </form>
  );
}

export function DeleteRecordForm({ module, recordId }: { module: ModuleKey; recordId: string }) {
  const [state, action, pending] = useActionState(deleteHrmRecord, emptyState);
  return (
    <form
      action={action}
      className="inline-flex flex-col items-start gap-1"
      onSubmit={(event) => {
        if (!window.confirm("Delete this record? This cannot be undone.")) event.preventDefault();
      }}
    >
      <input name="module" type="hidden" value={module} />
      <input name="record_id" type="hidden" value={recordId} />
      <button aria-label="Delete record" className="rounded-md p-2 text-[#898e9a] hover:bg-red-50 hover:text-red-700 disabled:opacity-60" disabled={pending} type="submit">
        <Trash2 size={15} />
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

export function LeaveReviewForm({ leaveId }: { leaveId: string }) {
  const [state, action, pending] = useActionState(reviewHrmLeave, emptyState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input name="leave_id" type="hidden" value={leaveId} />
      <input name="note" type="hidden" value="" />
      <button className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60" disabled={pending} name="decision" type="submit" value="approved">
        Approve
      </button>
      <button className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-60" disabled={pending} name="decision" type="submit" value="rejected">
        Reject
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

export function AttendanceQuickActions({ employees }: { employees: SelectOption[] }) {
  const [state, action, pending] = useActionState(recordAttendanceNow, emptyState);
  return (
    <section className="attendance-clock hr-panel" aria-labelledby="attendance-clock-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-widest text-[#b2e8ed]">Daily attendance</p><h2 id="attendance-clock-title" className="mt-2 text-lg font-semibold text-white">Check in and check out</h2><p className="mt-1 max-w-xl text-sm text-[#cfdee1]">Choose an active employee to record the current time in your organization’s timezone.</p></div>
      </div>
      <form action={action} className="mt-5 flex flex-wrap items-end gap-3">
        <label className="min-w-0 grow basis-56 text-xs font-medium text-[#e2f1f2]">Employee
          <select className="mt-1.5 h-11 w-full rounded-xl border border-white/20 bg-white px-3 text-sm text-[#173b53]" name="employee_id" required defaultValue="">
            <option value="">Select an active employee</option>
            {employees.map((employee) => <option key={employee.value} value={employee.value}>{employee.label}</option>)}
          </select>
        </label>
        <button className="h-11 rounded-xl bg-[#a4e4e8] px-5 text-sm font-semibold text-[#103c4a] hover:bg-[#c0f1f0] disabled:opacity-60" disabled={pending || employees.length === 0} name="direction" value="check_in" type="submit">{pending ? "Recording…" : "Check in now"}</button>
        <button className="h-11 rounded-xl border border-white/40 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20 disabled:opacity-60" disabled={pending || employees.length === 0} name="direction" value="check_out" type="submit">Check out now</button>
      </form>
      {employees.length === 0 && <p className="mt-3 text-xs text-[#e2f1f2]">No active employees are available.</p>}
      {state.error && <p className="mt-3 text-sm text-[#ffd8d0]" role="alert">{state.error}</p>}
      {state.success && <p className="mt-3 text-sm text-[#b9f3db]" role="status">{state.success}</p>}
    </section>
  );
}
