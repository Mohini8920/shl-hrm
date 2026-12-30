"use client";

import { useEffect, useMemo, useState } from "react";
import { useActionState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Minus,
  Pencil,
  Plus,
  Search,
  Sun,
  Trash2,
  UserX,
  X,
} from "lucide-react";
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

const statusBadgeStyles: Record<string, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  present: "border-emerald-200 bg-emerald-50 text-emerald-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  on_leave: "border-amber-200 bg-amber-50 text-amber-800",
  late: "border-amber-200 bg-amber-50 text-amber-800",
  half_day: "border-blue-200 bg-blue-50 text-blue-800",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  leave: "border-blue-200 bg-blue-50 text-blue-800",
  inactive: "border-slate-200 bg-slate-100 text-slate-700",
  absent: "border-rose-200 bg-rose-50 text-rose-800",
  rejected: "border-rose-200 bg-rose-50 text-rose-800",
  terminated: "border-rose-200 bg-rose-50 text-rose-800",
};

function exportAttendanceCsv(records: HrmRow[]) {
  const headers = ["Employee", "Date", "Check In", "Check Out", "Status", "Notes"];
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
    return (
      <p aria-live="polite" className="text-xs font-medium text-red-700" role="alert">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p aria-live="polite" className="text-xs font-medium text-emerald-700" role="status">
        {state.success}
      </p>
    );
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

function formatStatusLabel(value: unknown) {
  if (typeof value !== "string" || !value) return "—";
  const spaced = value.replaceAll("_", " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function RecordForm({
  module,
  definition,
  options,
  record,
  onCancel,
}: {
  module: ModuleKey;
  definition: ModuleDefinition;
  options: Options;
  record?: HrmRow;
  onCancel?: () => void;
}) {
  const [state, action, pending] = useActionState(saveHrmRecord, emptyState);
  const controlClass =
    module === "attendance"
      ? "mt-1.5 h-10 w-full rounded-xl border border-[#e5d8f0] bg-white px-3 text-sm text-[#38204d] outline-none transition hover:border-[#c9addd] focus:border-[#9460b5] focus:ring-2 focus:ring-[#f3eafd]"
      : "mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm text-[#30333e] outline-none transition focus:border-[#7774e5]";
  return (
    <form action={action} className="space-y-4">
      <input name="module" type="hidden" value={module} />
      {record && <input name="record_id" type="hidden" value={record.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        {definition.fields.map((field) => {
          const value = fieldValue(record, field);
          const labelContent = (
            <span>
              {field.label}
              {field.required && <span className="ml-0.5 text-rose-600">*</span>}
            </span>
          );

          if (field.kind === "textarea") {
            return (
              <label className="text-xs font-medium text-[#555b68] sm:col-span-2" key={field.name}>
                {labelContent}
                <textarea
                  className={`mt-1.5 min-h-20 w-full rounded-xl border bg-white px-3 py-2 text-sm outline-none transition ${
  module === "attendance"
    ? "border-[#e5d8f0] text-[#38204d] hover:border-[#c9addd] focus:border-[#9460b5] focus:ring-2 focus:ring-[#f3eafd]"
    : "border-[#e4e6ec] text-[#30333e] focus:border-[#7774e5]"
}`}
                  defaultValue={value}
                  maxLength={2000}
                  name={field.name}
                  placeholder={field.placeholder}
                  required={field.required}
                />
              </label>
            );
          }

          if (field.kind === "select") {
            const choices = field.choices ?? (field.optionsKey ? options[field.optionsKey] ?? [] : []);
            const emptyLabel = field.required
              ? `Select ${field.label.toLowerCase()}`
              : choices.length === 0 && field.optionsKey
                ? `No ${field.label.toLowerCase()}s added`
                : "Not set";

            return (
              <label className="text-xs font-medium text-[#555b68]" key={field.name}>
                {labelContent}
                <div className="relative mt-1.5">
                  <select
                    className={`h-10 w-full appearance-none rounded-xl border bg-white py-0 pr-9 pl-3 text-sm leading-[38px] outline-none transition ${
  module === "attendance"
    ? "border-[#e5d8f0] text-[#38204d] hover:border-[#c9addd] focus:border-[#9460b5] focus:ring-2 focus:ring-[#f3eafd]"
    : "border-[#e4e6ec] text-[#30333e] focus:border-[#7774e5]"
}`}
                    defaultValue={value}
                    name={field.name}
                    required={field.required}
                  >
                    <option value="">{emptyLabel}</option>
                    {choices.map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#858a97]"
                    size={15}
                  />
                </div>
              </label>
            );
          }

          return (
            <label className="text-xs font-medium text-[#555b68]" key={field.name}>
              {labelContent}
              <input
                autoComplete={field.kind === "email" ? "email" : undefined}
                className={controlClass}
                defaultValue={value}
                maxLength={field.kind === "date" ? undefined : 160}
                name={field.name}
                placeholder={field.placeholder}
                required={field.required}
                type={field.kind ?? "text"}
              />
            </label>
          );
        })}
      </div>
      <ActionMessage state={state} />
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {onCancel && (
          <button
            className="h-9 rounded-lg border border-[#e4e6ec] bg-white px-4 text-xs font-semibold text-[#555b68] transition hover:bg-[#f6f7f9]"
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
        <button
          className={`h-10 rounded-xl px-5 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 disabled:opacity-60 ${
  module === "attendance"
    ? "bg-gradient-to-r from-[#7836a5] to-[#ad58d1] hover:from-[#64288f] hover:to-[#9842bd]"
    : "bg-[#514ed5] hover:bg-[#403bb3]"
}`}
          disabled={pending}
          type="submit"
        >
          {pending ? "Saving…" : record ? "Save changes" : "Create record"}
        </button>
      </div>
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
      <button
        aria-label="Delete record"
        className="rounded-md p-2 text-[#898e9a] transition hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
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
      <button
        className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
        disabled={pending}
        name="decision"
        type="submit"
        value="approved"
      >
        Approve
      </button>
      <button
        className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-60"
        disabled={pending}
        name="decision"
        type="submit"
        value="rejected"
      >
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
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(
    records.length === 0 && (module !== "leaves" || canRequestLeave),
  );
  const [editingRecord, setEditingRecord] = useState<HrmRow | null>(null);

  useEffect(() => {
    if (!editingRecord) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEditingRecord(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingRecord]);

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

      const matchesDepartment =
        departmentFilter === "all" || row.department_id === departmentFilter;

      const date = String(row.work_date ?? "").slice(0, 10);
      const matchesFromDate = !fromDate || date >= fromDate;
      const matchesToDate = !toDate || date <= toDate;

      if (module === "attendance") {
        return matchesSearch && matchesStatus && matchesFromDate && matchesToDate;
      }
      if (module === "employees") {
        return matchesSearch && matchesStatus && matchesDepartment;
      }
      return matchesSearch;
    });
  }, [records, search, statusFilter, departmentFilter, fromDate, toDate, module]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      statusFilter !== "all" ||
      departmentFilter !== "all" ||
      fromDate ||
      toDate,
  );

  const attendanceStats = useMemo(() => {
    return {
      present: records.filter((r) => r.status === "present").length,
      absent: records.filter((r) => r.status === "absent").length,
      late: records.filter((r) => r.status === "late").length,
      halfDay: records.filter((r) => r.status === "half_day").length,
    };
  }, [records]);

  const addButtonLabel =
    module === "leaves"
      ? canManage
        ? "Create leave request"
        : "Apply for leave"
      : `Add ${definition.title.toLowerCase().replace(/s$/, "")}`;

  return (
    <main className={`mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-10 ${
  module === "attendance" ? "text-[#26143b]" : ""
}`}>
  {module === "attendance" ? (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#ead8ff] bg-[#f8f0ff] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8545b8]">
            <CalendarDays size={14} />
            Workforce management
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#28143d] sm:text-4xl">
            Attendance Management
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#81748e]">
            Monitor employee attendance, track working hours and manage daily records.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#eadcf5] bg-white px-4 py-3 shadow-sm">
          <div className="flex size-9 items-center justify-center rounded-lg bg-[#f3e8ff] text-[#9148c4]">
            <CalendarDays size={18} />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9586a1]">
              Attendance records
            </p>
            <p className="text-lg font-bold text-[#38204d]">
              {records.length}
            </p>
          </div>
        </div>
      </div>
    </>
  ) : (
    <>
      <p className="text-xs font-medium text-[#828795]">
        HRM / {definition.title}
      </p>
      <header className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em]">
            {definition.title}
          </h1>
          <p className="mt-1 text-sm text-[#7b808d]">
            {definition.description}
          </p>
        </div>
        <span className="rounded-lg border border-[#e8eaf0] bg-white px-3 py-2 text-xs text-[#747a87]">
          {hasActiveFilters
            ? `Showing ${filtered.length} of ${records.length}`
            : records.length === 100
              ? "Showing latest 100 records"
              : `${records.length} ${records.length === 1 ? "record" : "records"}`}
        </span>
      </header>
    </>
  )}

      {module === "attendance" && !migrationError && (
  <section className="mt-2">
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-base font-bold text-[#38204d]">
          Attendance overview
        </h2>
        <p className="mt-1 text-xs text-[#92849e]">
          Summary of the latest {records.length} loaded records
        </p>
      </div>
      <span className="rounded-full bg-[#f6edff] px-3 py-1 text-[11px] font-semibold text-[#8747b5]">
        Live overview
      </span>
    </div>

    <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
      {[
        {
          label: "Present",
          value: attendanceStats.present,
          icon: CheckCircle2,
          color: "bg-[#e9f9f0] text-[#15945a]",
          accent: "border-t-[#42bd83]",
          description: "Employees present",
        },
        {
          label: "Absent",
          value: attendanceStats.absent,
          icon: UserX,
          color: "bg-[#fff0f1] text-[#d94d65]",
          accent: "border-t-[#ec7182]",
          description: "Employees absent",
        },
        {
          label: "Late arrivals",
          value: attendanceStats.late,
          icon: Clock3,
          color: "bg-[#fff5e7] text-[#d58a25]",
          accent: "border-t-[#e9ad4d]",
          description: "Late check-ins",
        },
        {
          label: "Half day",
          value: attendanceStats.halfDay,
          icon: Sun,
          color: "bg-[#f0edff] text-[#7855c7]",
          accent: "border-t-[#a18ae8]",
          description: "Half-day records",
        },
      ].map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.label}
            className={`group rounded-2xl border border-[#e8d9f5] border-t-4 ${item.accent} bg-gradient-to-br from-white via-white to-[#faf5ff] p-6 shadow-[0_4px_18px_rgba(91,45,130,0.07)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#d9b9f2] hover:shadow-[0_14px_30px_rgba(91,45,130,0.13)]`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#776783]">
                {item.label}
              </span>
              <div className={`flex size-10 items-center justify-center rounded-xl ${item.color} transition group-hover:scale-110`}>
                <Icon size={19} />
              </div>
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-[#352044]">
              {item.value}
            </p>

            <p className="mt-1 text-[11px] text-[#a092aa]">
              {item.description}
            </p>
          </div>
        );
      })}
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
            <section className={`mt-6 rounded-2xl border bg-white p-5 shadow-sm transition-all sm:p-6 ${
              module === "attendance"
              ? "border-[#e5d8f0] shadow-[0_4px_18px_rgba(91,45,130,0.06)]"
              : "border-[#e8eaf0]"
            }`}>
              <button
                aria-expanded={isCreateOpen}
                className={`flex w-full items-center justify-between gap-2 rounded-xl text-left text-sm font-semibold transition ${
  module === "attendance"
    ? "text-[#49305f] hover:text-[#8545b8]"
    : "text-[#30333e]"
}`}
                onClick={() => setIsCreateOpen((prev) => !prev)}
                type="button"
              >
                <span className="inline-flex items-center gap-2">
                  {isCreateOpen ? (
                    <Minus size={16} className="text-[#514ed5]" />
                  ) : (
                    <Plus size={16} className="text-[#514ed5]" />
                  )}
                  {addButtonLabel}
                </span>
                <span className="text-xs font-medium text-[#747a87]">
                  {isCreateOpen ? "Hide form" : "Open form"}
                </span>
              </button>
              {isCreateOpen && (
                <div className="mt-5 border-t border-[#f0f1f4] pt-5">
                  <RecordForm
                    definition={definition}
                    module={module}
                    onCancel={() => setIsCreateOpen(false)}
                    options={options}
                  />
                </div>
              )}
            </section>
          )}

          {module === "leaves" && !canRequestLeave && !canManage && (
            <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              Your employee profile is not linked to this account. Contact HR to request leave.
            </p>
          )}

          <section className={`mt-6 overflow-hidden rounded-2xl border bg-white shadow-sm ${
            module === "attendance"
            ? "border-[#eadcf5] shadow-[0_5px_24px_rgba(91,45,130,0.06)]"
            : "border-[#e8eaf0]"
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceef2] px-4 py-4 sm:px-5">
              <h2 className={`text-sm font-bold ${
  module === "attendance" ? "text-[#38204d]" : "text-[#30333e]"
}`}>
  {module === "attendance" ? "Attendance records" : "Records"}
</h2>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <label className={`flex h-10 min-w-52 flex-1 items-center gap-2 rounded-xl border bg-white px-3 transition focus-within:ring-2 sm:flex-initial ${
  module === "attendance"
    ? "border-[#e7d7f3] text-[#9160ad] focus-within:border-[#a65bd1] focus-within:ring-[#f1e3fc]"
    : "border-[#e4e6ec] text-[#858a97] focus-within:border-[#7774e5]"
}`}>
                  <Search size={15} className="shrink-0" />
                  <input
                    aria-label="Search records"
                    className="w-full bg-transparent text-xs text-[#343844] outline-none"
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search records..."
                    value={search}
                  />
                  {search && (
                    <button
                      aria-label="Clear search"
                      className="rounded p-0.5 text-[#858a97] hover:text-[#30333e]"
                      onClick={() => setSearch("")}
                      type="button"
                    >
                      <X size={13} />
                    </button>
                  )}
                </label>

                {module === "employees" && (
                  <>
                    <div className="relative">
                      <select
                        aria-label="Filter by department"
                        className="h-9 appearance-none rounded-lg border border-[#e4e6ec] bg-white pr-8 pl-2.5 text-xs text-[#343844] outline-none focus:border-[#7774e5]"
                        onChange={(event) => setDepartmentFilter(event.target.value)}
                        value={departmentFilter}
                      >
                        <option value="all">All departments</option>
                        {(options.departments ?? []).map((dept) => (
                          <option key={dept.value} value={dept.value}>
                            {dept.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#858a97]"
                        size={13}
                      />
                    </div>

                    <div className="relative">
                      <select
                        aria-label="Filter by status"
                        className="h-9 appearance-none rounded-lg border border-[#e4e6ec] bg-white pr-8 pl-2.5 text-xs text-[#343844] outline-none focus:border-[#7774e5]"
                        onChange={(event) => setStatusFilter(event.target.value)}
                        value={statusFilter}
                      >
                        <option value="all">All statuses</option>
                        <option value="active">Active</option>
                        <option value="on_leave">On leave</option>
                        <option value="inactive">Inactive</option>
                        <option value="terminated">Terminated</option>
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#858a97]"
                        size={13}
                      />
                    </div>
                  </>
                )}

                {module === "attendance" && (
                  <>
                    <div className="relative">
                      <select
                        aria-label="Filter by status"
                        className="h-9 appearance-none rounded-lg border border-[#e4e6ec] bg-white pr-8 pl-2.5 text-xs text-[#343844]"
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
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#858a97]"
                        size={13}
                      />
                    </div>

                    <input
                      aria-label="From date"
                      type="date"
                      className="h-10 rounded-xl border border-[#e4e6ec] bg-white px-3 text-xs font-medium text-[#555b68] outline-none transition hover:border-[#c5c8d2] focus:border-[#7774e5] focus:ring-2 focus:ring-[#eeedff]"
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
  className={`flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 ${
    module === "attendance"
      ? "bg-gradient-to-r from-[#7836a5] to-[#ad58d1] shadow-[#a45acb]/20 hover:from-[#64288f] hover:to-[#9842bd]"
      : "bg-[#514ed5] hover:bg-[#403bb3]"
  }`}
>
  <Download size={14} />
  Export CSV
</button>

                  </>
                )}

                {hasActiveFilters && (
                  <button
                    className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#514ed5] hover:bg-[#f3f2ff]"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                      setDepartmentFilter("all");
                      setFromDate("");
                      setToDate("");
                    }}
                    type="button"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="text-sm font-medium text-[#555b68]">
                  {records.length
                    ? "No matching records."
                    : module === "leaves"
                      ? "No leave requests found."
                      : `No ${definition.title.toLowerCase()} found.`}
                </p>
                {!records.length && (canManage || (module === "leaves" && canRequestLeave)) && (
                  <p className="mt-1 text-xs text-[#898e9a]">Use the form above to add the first record.</p>
                )}
              </div>
            ) : (
              <>
                {/* Mobile Card List (< md) */}
                <div className="divide-y divide-[#f0f1f4] md:hidden">
                  {filtered.map((record) => (
                    <div className="space-y-3 p-4" key={record.id}>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        {definition.columns.map((column) => (
                          <div className="min-w-0" key={column.key}>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#858a97]">
                              {column.label}
                            </p>
                            <div className="mt-0.5 truncate text-xs text-[#30333e]">
                              {column.key === "status" ? (
                                <StatusBadge module={module} value={record[column.key]} />
                              ) : (
                                formatCell(record[column.key])
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      {(canManage && definition.editable) || (module === "leaves" && canManage) ? (
                        <div className="flex items-center justify-end gap-2 border-t border-[#f0f1f4] pt-2.5">
                          {module === "leaves" ? (
                            record.status === "pending" ? (
                              <LeaveReviewForm leaveId={record.id} />
                            ) : (
                              <span className="text-xs text-[#858a97]">Reviewed</span>
                            )
                          ) : (
                            <>
                              <button
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#e4e6ec] px-2.5 py-1.5 text-xs font-medium text-[#555b68] hover:border-[#7774e5] hover:text-[#514ed5]"
                                onClick={() => setEditingRecord(record)}
                                type="button"
                              >
                                <Pencil size={13} /> Edit
                              </button>
                              <DeleteRecordForm module={module} recordId={record.id} />
                            </>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left">
                    <thead>
                      <tr className={`border-b ${
  module === "attendance"
    ? "border-[#eadcf5] bg-[#f8f1ff]"
    : "border-[#eceef2] bg-[#fafbfc]"
}`}>
                        {definition.columns.map((column) => (
                          <th
                            className={`px-4 py-4 text-[10px] font-bold uppercase tracking-[0.1em] ${
  module === "attendance" ? "text-[#80519b]" : "text-[#858a97]"
}`}
                            key={column.key}
                          >
                            {column.label}
                          </th>
                        ))}
                        {(canManage && definition.editable) || (module === "leaves" && canManage) ? (
                          <th className="px-3 py-3 text-right text-[10px] font-semibold uppercase tracking-wide text-[#858a97]">
                            Actions
                          </th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f1f4]">
                      {filtered.map((record) => (
                        <tr
  className={`transition-colors ${
    module === "attendance"
      ? "hover:bg-[#fbf6ff]"
      : "hover:bg-[#fafbfc]"
  }`}
  key={record.id}
>
                          {definition.columns.map((column) => (
                            <td className={`max-w-44 truncate px-4 py-4 text-xs ${
  module === "attendance" ? "text-[#51405f]" : "text-[#555b68]"
}`} key={column.key}>
                              {column.key === "status" ? (
                                <StatusBadge module={module} value={record[column.key]} />
                              ) : (
                                formatCell(record[column.key])
                              )}
                            </td>
                          ))}
                          {(canManage && definition.editable) || (module === "leaves" && canManage) ? (
                            <td className="px-3 py-3 text-right">
                              {module === "leaves" ? (
                                record.status === "pending" ? (
                                  <LeaveReviewForm leaveId={record.id} />
                                ) : (
                                  <span className="text-xs text-[#858a97]">Reviewed</span>
                                )
                              ) : (
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#e4e6ec] bg-white px-2.5 py-1.5 text-xs font-medium text-[#555b68] transition hover:border-[#7774e5] hover:text-[#514ed5]"
                                    onClick={() => setEditingRecord(record)}
                                    type="button"
                                  >
                                    <Pencil size={13} /> Edit
                                  </button>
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
              </>
            )}
          </section>
        </>
      )}

      {/* Edit Slide-Over Drawer (outside table overflow container) */}
      {editingRecord && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex justify-end bg-[#14171f]/30 backdrop-blur-[1px]"
          onClick={() => setEditingRecord(null)}
          role="dialog"
        >
          <div
            className="flex h-full w-full max-w-xl flex-col border-l border-[#e4e6ec] bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#eceef2] px-6 py-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#858a97]">
                  Edit {definition.title.toLowerCase().replace(/s$/, "")}
                </p>
                <h2 className="mt-0.5 text-base font-semibold text-[#30333e]">
                  {String(editingRecord.full_name ?? editingRecord.name ?? editingRecord.title ?? "Record details")}
                </h2>
              </div>
              <button
                aria-label="Close edit drawer"
                className="flex size-8 items-center justify-center rounded-lg border border-[#e4e6ec] text-[#555b68] hover:bg-[#f6f7f9]"
                onClick={() => setEditingRecord(null)}
                type="button"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <RecordForm
                definition={definition}
                key={editingRecord.id}
                module={module}
                onCancel={() => setEditingRecord(null)}
                options={options}
                record={editingRecord}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}


function StatusBadge({
  module,
  value,
}: {
  module: ModuleKey;
  value: unknown;
}) {
  const key = typeof value === "string" ? value : "";

  const attendanceStyles: Record<string, string> = {
    present: "border-[#c9ead8] bg-[#eaf8f0] text-[#23784b]",
    absent: "border-[#f3cbd2] bg-[#fff0f2] text-[#bd4058]",
    late: "border-[#f3dfb9] bg-[#fff7e8] text-[#a86b19]",
    half_day: "border-[#dfd2f5] bg-[#f4efff] text-[#7650a9]",
    leave: "border-[#d9d0f0] bg-[#f1edfb] text-[#68539a]",
  };

  const style =
    module === "attendance"
      ? attendanceStyles[key] ?? "border-[#eadcf5] bg-[#f8f1ff] text-[#80519b]"
      : statusBadgeStyles[key] ?? "border-slate-200 bg-slate-100 text-slate-700";

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide ${style}`}>
      {formatStatusLabel(value)}
    </span>
  );
}


function formatCell(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value !== "string") return String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value).toLocaleString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
  }
  return value.replaceAll("_", " ");
}
