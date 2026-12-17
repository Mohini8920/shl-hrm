"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import { Plus, Search, Trash2, Download } from "lucide-react";
import type { ModuleDefinition, ModuleField, ModuleKey, SelectOption } from "@/lib/hrm/modules";
import {
  deleteHrmRecord,
  reviewHrmLeave,
  saveHrmRecord,
  type HrmActionState,
} from "@/app/(workspace)/records/actions";

type HrmRow = Record<string, unknown> & { id: string };
type Options = Record<string, SelectOption[]>;
const emptyState: HrmActionState = {};
function exportAttendanceCsv(records: HrmRow[]) {
  const headers = [
    "Employee",
    "Date",
    "Check In",
    "Check Out",
    "Status",
    "Notes",
  ];

  const rows = records.map((record) => [
    record.employee_name ?? record.employee_id,
    record.work_date,
    record.check_in,
    record.check_out,
    record.status,
    record.notes,
  ]);

  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "attendance-records.csv";
  link.click();

  URL.revokeObjectURL(url);
}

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

function RecordForm({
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
    <form action={action} className="space-y-4">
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

function DeleteRecordForm({ module, recordId }: { module: ModuleKey; recordId: string }) {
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

function LeaveReviewForm({ leaveId }: { leaveId: string }) {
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

export function RecordManager({
  module,
  definition,
  records,
  options,
  canManage,
  canRequestLeave,
  migrationError,
}: {
  module: ModuleKey;
  definition: ModuleDefinition;
  records: HrmRow[];
  options: Options;
  canManage: boolean;
  canRequestLeave: boolean;
  migrationError?: string;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const filtered = useMemo(() => {
  const needle = search.trim().toLowerCase();

  return records.filter((row) => {
    const matchesSearch =
      !needle ||
      Object.values(row).some((value) =>
        String(value ?? "").toLowerCase().includes(needle),
      );

    const matchesStatus =
      statusFilter === "all" || row.status === statusFilter;

    const date = String(row.work_date ?? "").slice(0, 10);

    const matchesFromDate = !fromDate || date >= fromDate;
    const matchesToDate = !toDate || date <= toDate;

    return (
      matchesSearch &&
      (module !== "attendance" ||
        (matchesStatus && matchesFromDate && matchesToDate))
    );
  });
}, [records, search, statusFilter, fromDate, toDate, module]);

const attendanceStats = useMemo(() => {
  return {
    present: records.filter((r) => r.status === "present").length,
    absent: records.filter((r) => r.status === "absent").length,
    late: records.filter((r) => r.status === "late").length,
    halfDay: records.filter((r) => r.status === "half_day").length,
  };
}, [records]);

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9">
      <p className="text-xs font-medium text-[#828795]">HRM / {definition.title}</p>
      <header className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em]">{definition.title}</h1>
          <p className="mt-1 text-sm text-[#7b808d]">{definition.description}</p>
        </div>
        <span className="rounded-lg border border-[#e8eaf0] bg-white px-3 py-2 text-xs text-[#747a87]">
          {records.length === 100 ? "Showing latest 100 records" : `${records.length} ${records.length === 1 ? "record" : "records"}`}
        </span>
      </header>

      {module === "attendance" && !migrationError && (
  <section className="mt-6">
    <p className="mb-3 text-xs text-[#858a97]">
      Summary of the latest {records.length} loaded records
    </p>

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        {
          label: "Present",
          value: attendanceStats.present,
          color: "bg-emerald-50 text-emerald-700",
        },
        {
          label: "Absent",
          value: attendanceStats.absent,
          color: "bg-red-50 text-red-700",
        },
        {
          label: "Late",
          value: attendanceStats.late,
          color: "bg-amber-50 text-amber-700",
        },
        {
          label: "Half day",
          value: attendanceStats.halfDay,
          color: "bg-blue-50 text-blue-700",
        },
      ].map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-[#e8eaf0] bg-white p-4"
        >
          <span
            className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-medium ${item.color}`}
          >
            {item.label}
          </span>
          <p className="mt-3 text-2xl font-semibold text-[#30333e]">
            {item.value}
          </p>
        </div>
      ))}
    </div>
  </section>
)}
      {migrationError ? (
        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <h2 className="font-semibold">HRM database setup required</h2>
          <p className="mt-1 text-sm leading-6">{migrationError}</p>
          <p className="mt-2 text-xs">Apply the HRM migration in this repository to the existing SHL Supabase project.</p>
        </section>
      ) : (
        <>
          {(canManage || (module === "leaves" && canRequestLeave)) && (
            <details className="mt-6 rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6" open={records.length === 0 && (module !== "leaves" || canRequestLeave)}>
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#30333e]">
                <Plus size={16} className="text-[#514ed5]" />
                {module === "leaves"
                  ? canManage
                    ? "Create leave request"
                    : "Apply for leave"
                  : `Add ${definition.title.toLowerCase().replace(/s$/, "")}`}
              </summary>
              <div className="mt-5">
                <RecordForm definition={definition} module={module} options={options} />
              </div>
            </details>
          )}
          {module === "leaves" && !canRequestLeave && !canManage && (
            <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              Your employee profile is not linked to this account. Contact HR to request leave.
            </p>
          )}

          <section className="mt-5 overflow-hidden rounded-xl border border-[#e8eaf0] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceef2] px-4 py-4 sm:px-5">
  <h2 className="text-sm font-semibold text-[#30333e]">Records</h2>

  <div className="flex flex-wrap items-center gap-2">
    <label className="flex h-9 min-w-56 items-center gap-2 rounded-lg border border-[#e4e6ec] px-3 text-[#858a97]">
      <Search size={15} />
      <input
        aria-label="Search records"
        className="w-full bg-transparent text-xs text-[#343844] outline-none"
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search records"
        value={search}
      />
    </label>

    {module === "attendance" && (
      <>
        <select
          aria-label="Filter by status"
          className="h-9 rounded-lg border border-[#e4e6ec] bg-white px-2 text-xs"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="late">Late</option>
          <option value="half_day">Half day</option>
          <option value="leave">Leave</option>
        </select>

        <input
          aria-label="From date"
          type="date"
          className="h-9 rounded-lg border border-[#e4e6ec] px-2 text-xs"
          value={fromDate}
          onChange={(event) => setFromDate(event.target.value)}
        />

        <input
          aria-label="To date"
          type="date"
          className="h-9 rounded-lg border border-[#e4e6ec] px-2 text-xs"
          value={toDate}
          onChange={(event) => setToDate(event.target.value)}
        />

        <button
          type="button"
          onClick={() => exportAttendanceCsv(filtered)}
          disabled={filtered.length === 0}
          className="flex h-9 items-center gap-2 rounded-lg bg-[#514ed5] px-3 text-xs font-medium text-white hover:bg-[#403bb3] disabled:opacity-50"
        >
          <Download size={14} />
          Export CSV
        </button>
      </>
    )}
  </div>
</div>
            {filtered.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="text-sm font-medium text-[#555b68]">
                  {records.length ? "No matching records." : module === "leaves" ? "No leave requests found." : `No ${definition.title.toLowerCase()} found.`}
                </p>
                {!records.length && (canManage || (module === "leaves" && canRequestLeave)) && (
                  <p className="mt-1 text-xs text-[#898e9a]">Use the form above to add the first record.</p>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left">
                  <thead>
                    <tr className="border-b border-[#eceef2] bg-[#fafbfc]">
                      {definition.columns.map((column) => (
                        <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-[#858a97]" key={column.key}>{column.label}</th>
                      ))}
                      {(canManage && definition.editable) || (module === "leaves" && canManage) ? (
                        <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wide text-[#858a97]">Actions</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f1f4]">
                    {filtered.map((record) => (
                      <tr key={record.id}>
                        {definition.columns.map((column) => (
                          <td className="max-w-64 px-4 py-3 text-xs text-[#555b68]" key={column.key}>
                            {formatCell(record[column.key])}
                          </td>
                        ))}
                        {(canManage && definition.editable) || (module === "leaves" && canManage) ? (
                          <td className="px-4 py-3">
                            {module === "leaves" ? (
                              record.status === "pending" ? <LeaveReviewForm leaveId={record.id} /> : <span className="text-xs text-[#858a97]">Reviewed</span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <details className="relative">
                                  <summary className="cursor-pointer rounded-md border border-[#e4e6ec] px-2.5 py-1.5 text-xs font-medium text-[#555b68]">Edit</summary>
                                  <div className="absolute right-0 z-10 mt-2 w-[min(90vw,540px)] rounded-xl border border-[#e4e6ec] bg-white p-4 shadow-xl">
                                    <RecordForm definition={definition} module={module} options={options} record={record} />
                                  </div>
                                </details>
                                <DeleteRecordForm module={module} recordId={record.id} />
                              </div>
                            )}
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function formatCell(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value !== "string") return String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value).toLocaleString();
  return value.replaceAll("_", " ");
}
