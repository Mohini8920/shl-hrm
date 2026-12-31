"use client";

import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar as CalendarIcon,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  Paperclip,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Table as TableIcon,
  X,
  XCircle,
} from "lucide-react";
import {
  applyLeaveAction,
  cancelLeaveAction,
  reviewLeaveAction,
  type LeaveActionState,
} from "@/app/(workspace)/leaves/actions";
import {
  calculateLeaveDays,
  LEAVE_TYPE_LABELS,
  LEAVE_TYPE_LIMITS,
  LEAVE_TYPE_OPTIONS,
  TOTAL_ANNUAL_ALLOCATION,
  type LeaveDurationType,
} from "@/lib/hrm/leaves";

export type LeaveRecord = {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_code: string;
  employee_profile_id: string | null;
  leave_type: string;
  start_date: string;
  end_date: string;
  duration_type: LeaveDurationType;
  total_days: number;
  reason: string;
  status: string;
  review_note: string | null;
  reviewed_at: string | null;
  document_url: string | null;
  document_name: string | null;
  created_at: string;
};

export type LeaveEmployeeOption = {
  id: string;
  name: string;
  code: string;
  profile_id: string | null;
};

export type LeaveHoliday = {
  id: string;
  name: string;
  holiday_date: string;
};

type ToastItem = { id: number; tone: "success" | "error"; message: string };

type ReviewModalState =
  | { open: false }
  | { open: true; leave: LeaveRecord; decision: "approved" | "rejected" };

const emptyState: LeaveActionState = {};
const PAGE_SIZE = 8;

const statusStyles: Record<string, { label: string; badge: string; dot: string }> = {
  approved: {
    label: "Approved",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-500",
  },
  pending: {
    label: "Pending",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  rejected: {
    label: "Rejected",
    badge: "border-rose-200 bg-rose-50 text-rose-800",
    dot: "bg-rose-500",
  },
  cancelled: {
    label: "Cancelled",
    badge: "border-slate-200 bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
  },
};

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const parsed = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ApplyLeaveModal({
  employees,
  canManage,
  currentEmployeeId,
  existingLeaves,
  leaveYearStart,
  leaveYearEnd,
  initialDate,
  onClose,
  onNotify,
}: {
  employees: LeaveEmployeeOption[];
  canManage: boolean;
  currentEmployeeId: string | null;
  existingLeaves: LeaveRecord[];
  leaveYearStart: string;
  leaveYearEnd: string;
  initialDate?: string;
  onClose: () => void;
  onNotify: (tone: "success" | "error", message: string) => void;
}) {
  const [state, action, pending] = useActionState(applyLeaveAction, emptyState);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    currentEmployeeId ?? employees[0]?.id ?? "",
  );
  const [leaveType, setLeaveType] = useState<"personal" | "sick" | "annual" | "unpaid">("personal");
  const [durationType, setDurationType] = useState<LeaveDurationType>("full_day");
  const [startDate, setStartDate] = useState(initialDate ?? "");
  const [endDate, setEndDate] = useState(initialDate ?? "");

  const handledStateRef = useRef<LeaveActionState | null>(null);

  useEffect(() => {
    if (handledStateRef.current === state) return;
    handledStateRef.current = state;
    if (state.success) {
      onNotify("success", state.success);
      onClose();
    } else if (state.error) {
      onNotify("error", state.error);
    }
  }, [state, onClose, onNotify]);

  const effectiveEnd = durationType === "half_day" ? startDate : endDate;
  const totalDays = useMemo(
    () => calculateLeaveDays(startDate, effectiveEnd, durationType),
    [startDate, effectiveEnd, durationType],
  );

  const remainingForType = useMemo(() => {
    const limit = LEAVE_TYPE_LIMITS[leaveType];
    if (limit === null || limit === undefined) return null;
    const usedOrPending = existingLeaves
      .filter(
        (l) =>
          l.employee_id === selectedEmployeeId &&
          l.leave_type === leaveType &&
          (l.status === "approved" || l.status === "pending") &&
          l.start_date >= leaveYearStart &&
          l.start_date <= leaveYearEnd,
      )
      .reduce((sum, l) => sum + l.total_days, 0);
    return Math.max(0, limit - usedOrPending);
  }, [existingLeaves, selectedEmployeeId, leaveType, leaveYearStart, leaveYearEnd]);

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 text-sm text-[#181b22] outline-none transition focus:border-[#514ed5]";

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171f]/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e4e6ec] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#f0f1f4] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858a97]">
              New Leave Request
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#181b22]">Apply for leave</h2>
          </div>
          <button
            aria-label="Close apply leave modal"
            className="flex size-8 items-center justify-center rounded-lg border border-[#e4e6ec] text-[#555b68] hover:bg-[#f6f7f9]"
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        <form action={action} className="max-h-[82vh] space-y-4 overflow-y-auto p-6">
          {canManage ? (
            <label className="block text-xs font-medium text-[#555b68]">
              Employee <span className="text-rose-600">*</span>
              <div className="relative mt-1.5">
                <select
                  className="h-10 w-full appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-9 pl-3 text-sm leading-[38px] text-[#181b22] outline-none focus:border-[#514ed5]"
                  name="employee_id"
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  required
                  value={selectedEmployeeId}
                >
                  <option value="">Select employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} · {emp.code}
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
          ) : (
            <input name="employee_id" type="hidden" value={selectedEmployeeId} />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#555b68]">
              Leave Type <span className="text-rose-600">*</span>
              <div className="relative mt-1.5">
                <select
                  className="h-10 w-full appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-9 pl-3 text-sm leading-[38px] text-[#181b22] outline-none focus:border-[#514ed5]"
                  name="leave_type"
                  onChange={(e) =>
                    setLeaveType(e.target.value as "personal" | "sick" | "annual" | "unpaid")
                  }
                  required
                  value={leaveType}
                >
                  {LEAVE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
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

            <div>
              <span className="block text-xs font-medium text-[#555b68]">Duration</span>
              <input name="duration_type" type="hidden" value={durationType} />
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg border border-[#e4e6ec] bg-[#fafbfc] p-1">
                <button
                  className={`h-8 rounded-md text-xs font-medium transition ${
                    durationType === "full_day"
                      ? "bg-white text-[#514ed5] shadow-xs"
                      : "text-[#646a78] hover:text-[#181b22]"
                  }`}
                  onClick={() => setDurationType("full_day")}
                  type="button"
                >
                  Full Day
                </button>
                <button
                  className={`h-8 rounded-md text-xs font-medium transition ${
                    durationType === "half_day"
                      ? "bg-white text-[#514ed5] shadow-xs"
                      : "text-[#646a78] hover:text-[#181b22]"
                  }`}
                  onClick={() => {
                    setDurationType("half_day");
                    if (startDate) setEndDate(startDate);
                  }}
                  type="button"
                >
                  Half Day
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[#555b68]">
              Start Date <span className="text-rose-600">*</span>
              <input
                className={inputClass}
                name="start_date"
                onChange={(e) => {
                  const val = e.target.value;
                  setStartDate(val);
                  if (durationType === "half_day" || !endDate || endDate < val) {
                    setEndDate(val);
                  }
                }}
                required
                type="date"
                value={startDate}
              />
            </label>

            <label className="block text-xs font-medium text-[#555b68]">
              End Date <span className="text-rose-600">*</span>
              <input
                className={inputClass}
                min={startDate || undefined}
                name="end_date"
                onChange={(e) => setEndDate(e.target.value)}
                readOnly={durationType === "half_day"}
                required
                type="date"
                value={effectiveEnd}
              />
            </label>
          </div>

          {/* Live Calculated Days & Balance Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eceef4] bg-[#f8f9fc] px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#555b68]">
              <Clock className="text-[#514ed5]" size={14} />
              <span>
                Total leave days:{" "}
                <strong className="font-semibold text-[#181b22]">
                  {totalDays > 0 ? `${totalDays} ${totalDays === 1 ? "day" : "days"}` : "—"}
                </strong>
              </span>
            </div>
            {remainingForType !== null && (
              <span
                className={`text-xs font-medium ${
                  totalDays > remainingForType ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {remainingForType} days remaining ({LEAVE_TYPE_LABELS[leaveType]})
              </span>
            )}
          </div>

          <label className="block text-xs font-medium text-[#555b68]">
            Reason for Leave <span className="text-rose-600">*</span>
            <textarea
              className="mt-1.5 min-h-20 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 py-2 text-sm text-[#181b22] outline-none transition focus:border-[#514ed5]"
              maxLength={2000}
              minLength={3}
              name="reason"
              placeholder="Briefly describe the reason for leave..."
              required
            />
          </label>

          <label className="block text-xs font-medium text-[#555b68]">
            Supporting Document (optional)
            <input
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              className="mt-1.5 block w-full rounded-lg border border-dashed border-[#d8dae3] bg-[#fafbfc] px-3 py-2 text-xs text-[#555b68] file:mr-3 file:rounded-md file:border-0 file:bg-[#f3f2ff] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#514ed5]"
              name="document"
              type="file"
            />
            <span className="mt-1 block text-[11px] font-normal text-[#858a97]">
              PDF, PNG, JPG, or WEBP up to 10 MB.
            </span>
          </label>

          {state.error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800" role="alert">
              {state.error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#f0f1f4] pt-4">
            <button
              className="h-9 rounded-lg border border-[#e4e6ec] bg-white px-4 text-xs font-semibold text-[#555b68] hover:bg-[#f6f7f9]"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="h-9 rounded-lg bg-[#514ed5] px-4 text-xs font-semibold text-white hover:bg-[#403bb3] disabled:opacity-60"
              disabled={pending || totalDays <= 0}
              type="submit"
            >
              {pending ? "Submitting…" : "Submit leave request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ReviewConfirmModal({
  modal,
  onClose,
  onNotify,
}: {
  modal: Extract<ReviewModalState, { open: true }>;
  onClose: () => void;
  onNotify: (tone: "success" | "error", message: string) => void;
}) {
  const [state, action, pending] = useActionState(reviewLeaveAction, emptyState);
  const [note, setNote] = useState("");
  const isReject = modal.decision === "rejected";

  const handledStateRef = useRef<LeaveActionState | null>(null);

  useEffect(() => {
    if (handledStateRef.current === state) return;
    handledStateRef.current = state;
    if (state.success) {
      onNotify("success", state.success);
      onClose();
    } else if (state.error) {
      onNotify("error", state.error);
    }
  }, [state, onClose, onNotify]);

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171f]/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#e4e6ec] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-[#181b22]">
          {isReject ? "Reject leave request" : "Approve leave request"}
        </h2>
        <p className="mt-1 text-xs text-[#646a78]">
          {modal.leave.employee_name} · {LEAVE_TYPE_LABELS[modal.leave.leave_type] ?? modal.leave.leave_type} (
          {modal.leave.total_days} {modal.leave.total_days === 1 ? "day" : "days"},{" "}
          {formatDate(modal.leave.start_date)} – {formatDate(modal.leave.end_date)})
        </p>

        <form action={action} className="mt-4 space-y-4">
          <input name="leave_id" type="hidden" value={modal.leave.id} />
          <input name="decision" type="hidden" value={modal.decision} />

          <label className="block text-xs font-medium text-[#555b68]">
            {isReject ? (
              <>
                Rejection comment <span className="text-rose-600">*</span>
              </>
            ) : (
              "Approval comment (optional)"
            )}
            <textarea
              className="mt-1.5 min-h-20 w-full rounded-lg border border-[#e4e6ec] bg-white px-3 py-2 text-sm text-[#181b22] outline-none focus:border-[#514ed5]"
              maxLength={1000}
              name="note"
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isReject
                  ? "Provide a clear reason for rejecting this request..."
                  : "Optional manager note..."
              }
              required={isReject}
              value={note}
            />
          </label>

          {state.error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800" role="alert">
              {state.error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              className="h-9 rounded-lg border border-[#e4e6ec] bg-white px-4 text-xs font-semibold text-[#555b68] hover:bg-[#f6f7f9]"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className={`h-9 rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-60 ${
                isReject ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
              }`}
              disabled={pending || (isReject && !note.trim())}
              type="submit"
            >
              {pending ? "Updating…" : isReject ? "Confirm Reject" : "Confirm Approve"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CancelConfirmModal({
  leave,
  onClose,
  onNotify,
}: {
  leave: LeaveRecord;
  onClose: () => void;
  onNotify: (tone: "success" | "error", message: string) => void;
}) {
  const [state, action, pending] = useActionState(cancelLeaveAction, emptyState);

  const handledStateRef = useRef<LeaveActionState | null>(null);

  useEffect(() => {
    if (handledStateRef.current === state) return;
    handledStateRef.current = state;
    if (state.success) {
      onNotify("success", state.success);
      onClose();
    } else if (state.error) {
      onNotify("error", state.error);
    }
  }, [state, onClose, onNotify]);

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171f]/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#e4e6ec] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-[#181b22]">Cancel pending leave request?</h2>
        <p className="mt-1.5 text-xs leading-5 text-[#646a78]">
          This will withdraw the pending {LEAVE_TYPE_LABELS[leave.leave_type] ?? leave.leave_type} leave
          request for <strong>{leave.employee_name}</strong> ({formatDate(leave.start_date)} –{" "}
          {formatDate(leave.end_date)}).
        </p>

        <form action={action} className="mt-4 space-y-4">
          <input name="leave_id" type="hidden" value={leave.id} />
          {state.error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800" role="alert">
              {state.error}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              className="h-9 rounded-lg border border-[#e4e6ec] bg-white px-4 text-xs font-semibold text-[#555b68] hover:bg-[#f6f7f9]"
              onClick={onClose}
              type="button"
            >
              Keep request
            </button>
            <button
              className="h-9 rounded-lg bg-[#181b22] px-4 text-xs font-semibold text-white hover:bg-[#2a2f3a] disabled:opacity-60"
              disabled={pending}
              type="submit"
            >
              {pending ? "Cancelling…" : "Yes, cancel leave"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function LeaveDetailModal({
  leave,
  canManage,
  currentUserId,
  onClose,
  onApprove,
  onReject,
  onCancelRequest,
}: {
  leave: LeaveRecord;
  canManage: boolean;
  currentUserId: string;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  onCancelRequest: () => void;
}) {
  const meta = statusStyles[leave.status] ?? statusStyles.pending;
  const isOwner = leave.employee_profile_id === currentUserId;
  const canReview = canManage && leave.status === "pending" && !isOwner;
  const canCancel = leave.status === "pending" && (isOwner || canManage);

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171f]/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#e4e6ec] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}
            >
              <span className={`size-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
            <h2 className="mt-2 text-base font-semibold text-[#181b22]">{leave.employee_name}</h2>
            <p className="font-mono text-[11px] text-[#858a97]">{leave.employee_code}</p>
          </div>
          <button
            aria-label="Close leave details"
            className="flex size-8 items-center justify-center rounded-lg border border-[#e4e6ec] text-[#555b68] hover:bg-[#f6f7f9]"
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#eceef2] bg-[#fafbfc] p-3.5 text-xs">
          <div>
            <dt className="text-[11px] text-[#858a97]">Leave Type</dt>
            <dd className="mt-0.5 font-semibold text-[#181b22]">
              {LEAVE_TYPE_LABELS[leave.leave_type] ?? leave.leave_type}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#858a97]">Duration</dt>
            <dd className="mt-0.5 font-semibold text-[#181b22]">
              {leave.total_days} {leave.total_days === 1 ? "day" : "days"}{" "}
              {leave.duration_type === "half_day" ? "(Half Day)" : ""}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#858a97]">Dates</dt>
            <dd className="mt-0.5 font-mono text-[11px] text-[#30333e]">
              {formatDate(leave.start_date)} – {formatDate(leave.end_date)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#858a97]">Applied On</dt>
            <dd className="mt-0.5 font-mono text-[11px] text-[#30333e]">
              {formatDate(leave.created_at)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 space-y-2.5 text-xs">
          <div>
            <p className="font-medium text-[#858a97]">Reason</p>
            <p className="mt-1 leading-5 text-[#30333e]">{leave.reason}</p>
          </div>
          {leave.review_note && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-900">
              <p className="text-[11px] font-semibold">Manager Note</p>
              <p className="mt-0.5">{leave.review_note}</p>
            </div>
          )}
          {leave.document_url && (
            <a
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#514ed5] hover:underline"
              href={leave.document_url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <Paperclip size={13} /> {leave.document_name ?? "View supporting document"}
            </a>
          )}
        </div>

        {(canReview || canCancel) && (
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-[#f0f1f4] pt-4">
            {canReview && (
              <>
                <button
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                  onClick={onApprove}
                  type="button"
                >
                  <CheckCircle2 size={13} /> Approve
                </button>
                <button
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                  onClick={onReject}
                  type="button"
                >
                  <XCircle size={13} /> Reject
                </button>
              </>
            )}
            {canCancel && (
              <button
                className="h-8 rounded-lg border border-[#e4e6ec] bg-white px-3 text-xs font-medium text-[#555b68] hover:bg-[#f6f7f9]"
                onClick={onCancelRequest}
                type="button"
              >
                Cancel request
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LeaveCalendarView({
  leaves,
  holidays,
  canApply,
  onSelectDate,
  onSelectLeave,
}: {
  leaves: LeaveRecord[];
  holidays: LeaveHoliday[];
  canApply: boolean;
  onSelectDate: (isoDate: string) => void;
  onSelectLeave: (leave: LeaveRecord) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  });

  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const firstDayOffset = cursor.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthLabel = cursor.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const holidayMap = useMemo(() => {
    const map = new Map<string, LeaveHoliday[]>();
    for (const h of holidays) {
      const key = h.holiday_date.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(h);
      map.set(key, list);
    }
    return map;
  }, [holidays]);

  const activeLeaves = useMemo(
    () => leaves.filter((l) => l.status === "approved" || l.status === "pending"),
    [leaves],
  );

  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return activeLeaves
      .filter((l) => l.end_date >= today)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .slice(0, 6);
  }, [activeLeaves]);

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <section className="rounded-xl border border-[#e8eaf0] bg-white p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f1f4] pb-4">
          <div>
            <h2 className="text-sm font-semibold text-[#181b22]">{monthLabel}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[#646a78]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" /> Approved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" /> Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#B53389]" /> Holiday
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              aria-label="Previous month"
              className="flex size-8 items-center justify-center rounded-lg border border-[#e4e6ec] text-[#555b68] hover:bg-[#f6f7f9]"
              onClick={() => setCursor(new Date(Date.UTC(year, month - 1, 1)))}
              type="button"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              className="h-8 rounded-lg border border-[#e4e6ec] px-3 text-xs font-medium text-[#555b68] hover:bg-[#f6f7f9]"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));
              }}
              type="button"
            >
              Today
            </button>
            <button
              aria-label="Next month"
              className="flex size-8 items-center justify-center rounded-lg border border-[#e4e6ec] text-[#555b68] hover:bg-[#f6f7f9]"
              onClick={() => setCursor(new Date(Date.UTC(year, month + 1, 1)))}
              type="button"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wider text-[#858a97]">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div className="py-2" key={d}>
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-[#eceef2] bg-[#eceef2]">
          {cells.map((day, idx) => {
            if (day === null) {
              return <div className="min-h-22 bg-[#fafbfc] p-1.5" key={`empty-${idx}`} />;
            }
            const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayHolidays = holidayMap.get(iso) ?? [];
            const dayLeaves = activeLeaves.filter(
              (l) => l.start_date <= iso && l.end_date >= iso,
            );

            return (
              <div
                className={`min-h-22 bg-white p-1.5 transition ${
                  canApply ? "cursor-pointer hover:bg-[#f8f9ff]" : ""
                }`}
                key={iso}
                onClick={() => {
                  if (canApply) onSelectDate(iso);
                }}
                title={canApply ? `Click to apply leave starting ${iso}` : undefined}
              >
                <span className="text-[11px] font-semibold text-[#555b68]">{day}</span>
                <div className="mt-1 space-y-1">
                  {dayHolidays.map((h) => (
                    <div
                      className="truncate rounded border border-[#B53389]/25 bg-[#B53389]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#962770]"
                      key={h.id}
                      onClick={(e) => e.stopPropagation()}
                      title={`Holiday: ${h.name}`}
                    >
                      {h.name}
                    </div>
                  ))}
                  {dayLeaves.slice(0, 2).map((l) => (
                    <button
                      className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium transition hover:opacity-80 ${
                        l.status === "approved"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-800"
                      }`}
                      key={l.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLeave(l);
                      }}
                      title={`${l.employee_name} · ${LEAVE_TYPE_LABELS[l.leave_type] ?? l.leave_type} (${l.status})`}
                      type="button"
                    >
                      {l.employee_name.split(" ")[0]}
                    </button>
                  ))}
                  {dayLeaves.length > 2 && (
                    <p className="text-[10px] font-medium text-[#858a97]">
                      +{dayLeaves.length - 2} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-[#e8eaf0] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#181b22]">Upcoming leaves</h2>
        <p className="mt-1 text-xs text-[#7b808d]">Approved & pending upcoming time off</p>
        <div className="mt-4 space-y-3">
          {upcoming.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#e4e6ec] p-4 text-center text-xs text-[#858a97]">
              No upcoming leaves scheduled.
            </p>
          ) : (
            upcoming.map((l) => {
              const meta = statusStyles[l.status] ?? statusStyles.pending;
              return (
                <button
                  className="block w-full rounded-lg border border-[#eceef2] bg-[#fafbfc] p-3 text-left transition hover:border-[#cfd3df] hover:bg-white"
                  key={l.id}
                  onClick={() => onSelectLeave(l)}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[#181b22]">
                      {l.employee_name}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badge}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#646a78]">
                    {LEAVE_TYPE_LABELS[l.leave_type] ?? l.leave_type} · {l.total_days}{" "}
                    {l.total_days === 1 ? "day" : "days"}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#858a97]">
                    {formatDate(l.start_date)} – {formatDate(l.end_date)}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

export function LeaveDashboard({
  leaves,
  employees,
  holidays,
  canManage,
  currentUserId,
  currentEmployeeId,
  leaveYearStart,
  leaveYearEnd,
  leaveYearLabel,
}: {
  leaves: LeaveRecord[];
  employees: LeaveEmployeeOption[];
  holidays: LeaveHoliday[];
  canManage: boolean;
  currentUserId: string;
  currentEmployeeId: string | null;
  leaveYearStart: string;
  leaveYearEnd: string;
  leaveYearLabel: string;
}) {
  const [view, setView] = useState<"requests" | "calendar">("requests");
  const [applyOpen, setApplyOpen] = useState(false);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [detailLeave, setDetailLeave] = useState<LeaveRecord | null>(null);
  const [reviewModal, setReviewModal] = useState<ReviewModalState>({ open: false });
  const [cancelTarget, setCancelTarget] = useState<LeaveRecord | null>(null);
  const [balanceScope, setBalanceScope] = useState<string>(
    currentEmployeeId ?? (employees.length === 1 ? employees[0].id : "all"),
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"applied_desc" | "start_asc" | "days_desc">("applied_desc");
  const [page, setPage] = useState(1);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((tone: "success" | "error", message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  // Dynamic KPI Metrics computed from database records
  const kpis = useMemo(() => {
    const scopedEmployeeCount =
      balanceScope === "all" ? Math.max(employees.length, 1) : 1;
    const totalAllocation = TOTAL_ANNUAL_ALLOCATION * scopedEmployeeCount;

    const yearLeaves = leaves.filter((l) => {
      if (balanceScope !== "all" && l.employee_id !== balanceScope) return false;
      return l.start_date >= leaveYearStart && l.start_date <= leaveYearEnd;
    });

    const approvedPaidDays = yearLeaves
      .filter((l) => l.status === "approved" && l.leave_type !== "unpaid")
      .reduce((sum, l) => sum + l.total_days, 0);

    const approvedTotalDays = yearLeaves
      .filter((l) => l.status === "approved")
      .reduce((sum, l) => sum + l.total_days, 0);

    const pendingRequests = yearLeaves.filter((l) => l.status === "pending");
    const pendingDays = pendingRequests.reduce((sum, l) => sum + l.total_days, 0);
    const availableBalance = Math.max(0, totalAllocation - approvedPaidDays);

    const byType = LEAVE_TYPE_OPTIONS.map((opt) => {
      const used = yearLeaves
        .filter((l) => l.status === "approved" && l.leave_type === opt.value)
        .reduce((sum, l) => sum + l.total_days, 0);
      const total = opt.allocation !== null ? opt.allocation * scopedEmployeeCount : null;
      const remaining = total !== null ? Math.max(0, total - used) : null;
      return {
        value: opt.value,
        label: opt.label.replace(" Leave", ""),
        used,
        total,
        remaining,
      };
    });

    return {
      totalAllocation,
      availableBalance,
      approvedTotalDays,
      pendingCount: pendingRequests.length,
      pendingDays,
      byType,
    };
  }, [leaves, employees.length, balanceScope, leaveYearStart, leaveYearEnd]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = leaves.filter((l) => {
      if (balanceScope !== "all" && l.employee_id !== balanceScope) return false;
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (typeFilter !== "all" && l.leave_type !== typeFilter) return false;
      if (!q) return true;
      return [
        l.employee_name,
        l.employee_code,
        LEAVE_TYPE_LABELS[l.leave_type] ?? l.leave_type,
        l.reason,
        l.review_note ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "start_asc") return a.start_date.localeCompare(b.start_date);
      if (sortBy === "days_desc") return b.total_days - a.total_days;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [leaves, balanceScope, statusFilter, typeFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const canApply = canManage || Boolean(currentEmployeeId);

  return (
    <div className="relative min-h-screen">
      {/* Scoped Oceanic Blue-Teal-Aqua Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-[linear-gradient(155deg,#EAF9F6_0%,#F4FCFB_38%,#E3F4F6_72%,#D8EFF3_100%)]"
      >
        <div className="absolute -left-24 top-0 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-[#286B85]/18 via-[#4AA7B6]/20 to-[#A6DDE0]/18 blur-3xl" />
        <div className="absolute -right-24 top-24 h-[440px] w-[440px] rounded-full bg-gradient-to-br from-[#4AA7B6]/24 via-[#A6DDE0]/24 to-[#EAF9F6]/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-gradient-to-tr from-[#A6DDE0]/26 via-[#EAF9F6]/22 to-[#286B85]/12 blur-3xl" />
      </div>

      <main className="relative mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        {/* Toast Notifications */}
        {toasts.length > 0 && (
          <div className="fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2">
            {toasts.map((t) => (
              <div
                className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lg backdrop-blur-md ${
                  t.tone === "success"
                    ? "border-emerald-200 bg-emerald-50/95 text-emerald-900"
                    : "border-rose-200 bg-rose-50/95 text-rose-900"
                }`}
                key={t.id}
                role="status"
              >
                {t.tone === "success" ? (
                  <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={15} />
                ) : (
                  <AlertCircle className="mt-0.5 shrink-0 text-rose-600" size={15} />
                )}
                <span className="flex-1">{t.message}</span>
                <button
                  aria-label="Dismiss notification"
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                  type="button"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Executive Frosted-Glass Hero Header */}
        <header className="relative overflow-hidden rounded-3xl border border-[#A6DDE0]/65 bg-gradient-to-br from-[#111D2D] via-[#193B54] to-[#286B85] p-5 text-white shadow-[0_22px_54px_-24px_rgba(17,29,45,0.52)] sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-[#4AA7B6]/25 blur-3xl"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold tracking-wide text-[#A6DDE0]">
                  HRM / Leave Management · Leave Year {leaveYearLabel}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A6DDE0]/35 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#EAF9F6] backdrop-blur-md">
                  <ShieldCheck className="text-[#A6DDE0]" size={12} />
                  {canManage ? "HR / Admin Access" : "Self-Service"}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[30px]">
                Leave Management
              </h1>
              <p className="mt-1 text-sm text-[#A6DDE0]/90">
                Track leave balances, review requests, and view upcoming team time off.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canManage && employees.length > 0 && (
                <div className="relative">
                  <select
                    aria-label="Balance scope"
                    className="h-10 appearance-none rounded-2xl border border-[#A6DDE0]/35 bg-white/12 py-0 pr-8 pl-3.5 text-xs font-semibold text-[#EAF9F6] backdrop-blur-md outline-none transition hover:bg-white/20 focus:border-[#A6DDE0]"
                    onChange={(e) => {
                      setBalanceScope(e.target.value);
                      setPage(1);
                    }}
                    value={balanceScope}
                  >
                    <option className="text-[#111D2D]" value="all">
                      All employees ({employees.length})
                    </option>
                    {employees.map((emp) => (
                      <option className="text-[#111D2D]" key={emp.id} value={emp.id}>
                        {emp.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#A6DDE0]"
                    size={14}
                  />
                </div>
              )}

              {canApply && (
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#286B85] to-[#4AA7B6] px-4 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(74,167,182,0.7)] ring-1 ring-[#A6DDE0]/40 transition hover:brightness-110"
                  onClick={() => {
                    setPrefillDate(undefined);
                    setApplyOpen(true);
                  }}
                  type="button"
                >
                  <Plus size={15} />
                  Apply Leave
                </button>
              )}
            </div>
          </div>
        </header>

        {!canApply && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs font-medium text-amber-950 backdrop-blur-sm">
            Your account is not linked to an active employee profile yet. Contact HR to apply for leave.
          </div>
        )}

        {/* 1. Dashboard Overview Cards */}
        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Leave Allocation",
              value: `${kpis.totalAllocation} days`,
              subtitle: "Casual 6 · Sick 6 · Earned 12 / yr",
              icon: Layers,
              iconTone: "bg-[#193B54]/12 text-[#111D2D] ring-1 ring-[#193B54]/20",
              accentBar: "from-[#111D2D] via-[#193B54] to-[#286B85]",
            },
            {
              label: "Available Leave Balance",
              value: `${kpis.availableBalance} days`,
              subtitle: "Remaining paid leave this year",
              icon: Sparkles,
              iconTone: "bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/20",
              accentBar: "from-[#286B85] via-[#4AA7B6] to-emerald-500",
            },
            {
              label: "Approved Leaves",
              value: `${kpis.approvedTotalDays} days`,
              subtitle: `Approved in ${leaveYearLabel}`,
              icon: CalendarCheck2,
              iconTone: "bg-[#286B85]/12 text-[#193B54] ring-1 ring-[#286B85]/20",
              accentBar: "from-[#193B54] via-[#286B85] to-[#4AA7B6]",
            },
            {
              label: "Pending Requests",
              value: String(kpis.pendingCount),
              subtitle: `${kpis.pendingDays} ${kpis.pendingDays === 1 ? "day" : "days"} awaiting review`,
              icon: Clock,
              iconTone: "bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/20",
              accentBar: "from-amber-400 via-[#4AA7B6] to-[#286B85]",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                className="group relative overflow-hidden rounded-3xl border border-[#A6DDE0]/60 bg-gradient-to-br from-white/92 via-white/82 to-[#EAF9F6]/75 p-5 shadow-[0_8px_24px_-16px_rgba(17,29,45,0.16)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-16px_rgba(17,29,45,0.22)]"
                key={card.label}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${card.accentBar} opacity-80`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex size-9 items-center justify-center rounded-xl ${card.iconTone}`}>
                    <Icon size={17} />
                  </span>
                  <ArrowUpRight className="text-[#8cb2be]" size={14} />
                </div>
                <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-[#111D2D] sm:text-[28px]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#193B54]">{card.label}</p>
                <p className="mt-0.5 text-[11px] text-[#4c6b7a]">{card.subtitle}</p>
              </div>
            );
          })}
        </section>

        {/* Per-Type Balance Breakdown */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.byType.map((item) => {
            const pct =
              item.total && item.total > 0
                ? Math.min(100, Math.round((item.used / item.total) * 100))
                : 0;
            return (
              <div
                className="rounded-2xl border border-[#A6DDE0]/55 bg-white/80 px-4 py-3 shadow-[0_8px_20px_-16px_rgba(17,29,45,0.14)] backdrop-blur-xl"
                key={item.value}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#193B54]">{item.label}</span>
                  {item.total !== null && item.remaining !== null ? (
                    <span className="font-mono text-[11px] text-[#4c6b7a]">
                      <strong className="text-[#111D2D]">{item.remaining}</strong> / {item.total} left
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[#4c6b7a]">
                      {item.used} {item.used === 1 ? "day" : "days"} used
                    </span>
                  )}
                </div>
                {item.total !== null && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E3F4F6]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#193B54] to-[#4AA7B6] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* View Switcher */}
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-[#A6DDE0]/60 bg-white/85 p-1 backdrop-blur-md">
            <button
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                view === "requests"
                  ? "bg-gradient-to-r from-[#193B54] to-[#286B85] font-semibold text-white shadow-xs"
                  : "text-[#4c6b7a] hover:text-[#111D2D]"
              }`}
              onClick={() => setView("requests")}
              type="button"
            >
              <TableIcon size={14} /> Requests ({filtered.length})
            </button>
            <button
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                view === "calendar"
                  ? "bg-gradient-to-r from-[#193B54] to-[#286B85] font-semibold text-white shadow-xs"
                  : "text-[#4c6b7a] hover:text-[#111D2D]"
              }`}
              onClick={() => setView("calendar")}
              type="button"
            >
              <CalendarIcon size={14} /> Leave Calendar
            </button>
          </div>
        </div>

        {view === "calendar" ? (
          <LeaveCalendarView
            canApply={canApply}
            holidays={holidays}
            leaves={leaves}
            onSelectDate={(isoDate) => {
              setPrefillDate(isoDate);
              setApplyOpen(true);
            }}
            onSelectLeave={(leave) => setDetailLeave(leave)}
          />
        ) : (
          <section className="overflow-hidden rounded-3xl border border-[#A6DDE0]/60 bg-white/85 shadow-[0_20px_50px_-24px_rgba(17,29,45,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl">
            {/* Search & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A6DDE0]/45 bg-gradient-to-r from-[#EAF9F6]/80 via-white/90 to-[#A6DDE0]/20 px-4 py-4 sm:px-6">
            <label className="flex h-9 min-w-56 flex-1 items-center gap-2 rounded-lg border border-[#e4e6ec] bg-white px-3 text-[#858a97] focus-within:border-[#514ed5] sm:max-w-xs">
              <Search size={15} />
              <input
                aria-label="Search leave requests"
                className="w-full bg-transparent text-xs text-[#181b22] outline-none"
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search employee, reason..."
                value={search}
              />
              {search && (
                <button
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  type="button"
                >
                  <X size={13} />
                </button>
              )}
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <select
                  aria-label="Filter by status"
                  className="h-9 appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-8 pl-2.5 text-xs text-[#30333e]"
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  value={statusFilter}
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#858a97]"
                  size={13}
                />
              </div>

              <div className="relative">
                <select
                  aria-label="Filter by leave type"
                  className="h-9 appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-8 pl-2.5 text-xs text-[#30333e]"
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                  value={typeFilter}
                >
                  <option value="all">All leave types</option>
                  {LEAVE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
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
                  aria-label="Sort leave requests"
                  className="h-9 appearance-none rounded-lg border border-[#e4e6ec] bg-white py-0 pr-8 pl-2.5 text-xs text-[#30333e]"
                  onChange={(e) =>
                    setSortBy(e.target.value as "applied_desc" | "start_asc" | "days_desc")
                  }
                  value={sortBy}
                >
                  <option value="applied_desc">Newest applied</option>
                  <option value="start_asc">Start date</option>
                  <option value="days_desc">Most days</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#858a97]"
                  size={13}
                />
              </div>
            </div>
          </div>

          {paginated.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <FileText className="mx-auto text-[#c5c9d6]" size={28} />
              <p className="mt-3 text-sm font-medium text-[#30333e]">
                {leaves.length === 0 ? "No leave requests yet" : "No matching leave requests"}
              </p>
              <p className="mt-1 text-xs text-[#858a97]">
                {leaves.length === 0
                  ? "Click Apply Leave to submit your first request."
                  : "Try adjusting your search or filter criteria."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="divide-y divide-[#f0f1f4] md:hidden">
                {paginated.map((l) => {
                  const meta = statusStyles[l.status] ?? statusStyles.pending;
                  const isOwner = l.employee_profile_id === currentUserId;
                  const canReviewThis = canManage && l.status === "pending" && !isOwner;
                  const canCancelThis = l.status === "pending" && (isOwner || canManage);

                  return (
                    <div className="space-y-3 p-4" key={l.id}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#181b22]">{l.employee_name}</p>
                          <p className="font-mono text-[11px] text-[#858a97]">
                            {l.employee_code} · {LEAVE_TYPE_LABELS[l.leave_type] ?? l.leave_type}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}
                        >
                          <span className={`size-1.5 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#858a97]">Dates</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#30333e]">
                            {formatDate(l.start_date)} – {formatDate(l.end_date)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#858a97]">
                            Total Days
                          </p>
                          <p className="mt-0.5 font-medium text-[#181b22]">
                            {l.total_days} {l.total_days === 1 ? "day" : "days"}{" "}
                            {l.duration_type === "half_day" ? "(Half)" : ""}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-[#555b68]">{l.reason}</p>
                      {l.review_note && (
                        <p className="text-[11px] text-rose-700">Note: {l.review_note}</p>
                      )}

                      {(canReviewThis || canCancelThis) && (
                        <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[#f0f1f4] pt-2.5">
                          {canReviewThis && (
                            <>
                              <button
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800"
                                onClick={() =>
                                  setReviewModal({ open: true, leave: l, decision: "approved" })
                                }
                                type="button"
                              >
                                <CheckCircle2 size={12} /> Approve
                              </button>
                              <button
                                className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-800"
                                onClick={() =>
                                  setReviewModal({ open: true, leave: l, decision: "rejected" })
                                }
                                type="button"
                              >
                                <XCircle size={12} /> Reject
                              </button>
                            </>
                          )}
                          {canCancelThis && (
                            <button
                              className="rounded-md border border-[#e4e6ec] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#555b68]"
                              onClick={() => setCancelTarget(l)}
                              type="button"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-[#eceef2] bg-white text-[10px] font-semibold uppercase tracking-wider text-[#858a97]">
                      <th className="px-3 py-3">Employee</th>
                      <th className="px-3 py-3">Type</th>
                      <th className="px-3 py-3">Start</th>
                      <th className="px-3 py-3">End</th>
                      <th className="px-3 py-3">Days</th>
                      <th className="px-3 py-3">Applied</th>
                      <th className="px-3 py-3">Reason</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f1f4]">
                    {paginated.map((l) => {
                      const meta = statusStyles[l.status] ?? statusStyles.pending;
                      const isOwner = l.employee_profile_id === currentUserId;
                      const canReviewThis = canManage && l.status === "pending" && !isOwner;
                      const canCancelThis = l.status === "pending" && (isOwner || canManage);

                      return (
                        <tr className="hover:bg-[#fafbfc]" key={l.id}>
                          <td className="px-3 py-3.5">
                            <p className="text-xs font-semibold text-[#181b22]">{l.employee_name}</p>
                            <p className="font-mono text-[11px] text-[#858a97]">{l.employee_code}</p>
                          </td>
                          <td className="px-3 py-3.5 text-xs font-medium text-[#30333e]">
                            {LEAVE_TYPE_LABELS[l.leave_type] ?? l.leave_type}
                          </td>
                          <td className="px-3 py-3.5 font-mono text-xs text-[#555b68]">
                            {formatDate(l.start_date)}
                          </td>
                          <td className="px-3 py-3.5 font-mono text-xs text-[#555b68]">
                            {formatDate(l.end_date)}
                          </td>
                          <td className="px-3 py-3.5 text-xs font-medium text-[#181b22]">
                            {l.total_days} {l.total_days === 1 ? "day" : "days"}
                            {l.duration_type === "half_day" && (
                              <span className="ml-1 text-[10px] text-[#858a97]">(Half)</span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 font-mono text-xs text-[#858a97]">
                            {formatDate(l.created_at)}
                          </td>
                          <td className="max-w-40 px-3 py-3.5 text-xs text-[#555b68]">
                            <p className="truncate" title={l.reason}>
                              {l.reason}
                            </p>
                            {l.review_note && (
                              <p
                                className="mt-0.5 truncate text-[11px] text-rose-700"
                                title={l.review_note}
                              >
                                Note: {l.review_note}
                              </p>
                            )}
                            {l.document_url && (
                              <a
                                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#514ed5] hover:underline"
                                href={l.document_url}
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                <Paperclip size={11} /> {l.document_name ?? "Attachment"}
                              </a>
                            )}
                          </td>
                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}
                            >
                              <span className={`size-1.5 rounded-full ${meta.dot}`} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {canReviewThis && (
                                <>
                                  <button
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                                    onClick={() =>
                                      setReviewModal({ open: true, leave: l, decision: "approved" })
                                    }
                                    type="button"
                                  >
                                    <CheckCircle2 size={12} /> Approve
                                  </button>
                                  <button
                                    className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
                                    onClick={() =>
                                      setReviewModal({ open: true, leave: l, decision: "rejected" })
                                    }
                                    type="button"
                                  >
                                    <XCircle size={12} /> Reject
                                  </button>
                                </>
                              )}
                              {canCancelThis && (
                                <button
                                  className="rounded-md border border-[#e4e6ec] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#555b68] hover:bg-[#f6f7f9]"
                                  onClick={() => setCancelTarget(l)}
                                  type="button"
                                >
                                  Cancel
                                </button>
                              )}
                              {!canReviewThis && !canCancelThis && (
                                <span className="text-[11px] text-[#858a97]">—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef2] bg-[#fafbfc] px-4 py-3 text-xs text-[#646a78] sm:px-5">
            <span>
              Showing <strong>{paginated.length}</strong> of <strong>{filtered.length}</strong>{" "}
              requests
            </span>
            <div className="flex items-center gap-2">
              <button
                className="h-8 rounded-lg border border-[#e4e6ec] bg-white px-3 text-xs font-medium disabled:opacity-40"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                type="button"
              >
                Previous
              </button>
              <span className="font-mono text-[11px]">
                Page {currentPage} / {totalPages}
              </span>
              <button
                className="h-8 rounded-lg border border-[#e4e6ec] bg-white px-3 text-xs font-medium disabled:opacity-40"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      {applyOpen && (
        <ApplyLeaveModal
          canManage={canManage}
          currentEmployeeId={currentEmployeeId}
          employees={employees}
          existingLeaves={leaves}
          initialDate={prefillDate}
          key={prefillDate ?? "apply-default"}
          leaveYearEnd={leaveYearEnd}
          leaveYearStart={leaveYearStart}
          onClose={() => {
            setApplyOpen(false);
            setPrefillDate(undefined);
          }}
          onNotify={notify}
        />
      )}

      {detailLeave && (
        <LeaveDetailModal
          canManage={canManage}
          currentUserId={currentUserId}
          leave={detailLeave}
          onApprove={() => {
            setReviewModal({ open: true, leave: detailLeave, decision: "approved" });
            setDetailLeave(null);
          }}
          onCancelRequest={() => {
            setCancelTarget(detailLeave);
            setDetailLeave(null);
          }}
          onClose={() => setDetailLeave(null)}
          onReject={() => {
            setReviewModal({ open: true, leave: detailLeave, decision: "rejected" });
            setDetailLeave(null);
          }}
        />
      )}

      {reviewModal.open && (
        <ReviewConfirmModal
          modal={reviewModal}
          onClose={() => setReviewModal({ open: false })}
          onNotify={notify}
        />
      )}

      {cancelTarget && (
        <CancelConfirmModal
          leave={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onNotify={notify}
        />
      )}
    </main>
    </div>
  );
}
