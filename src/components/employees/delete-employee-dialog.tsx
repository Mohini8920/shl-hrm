"use client";

import { useActionState, useEffect, useRef } from "react";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";
import { deleteEmployeeAction } from "@/app/(workspace)/employees/actions";
import type {
  EmployeeActionState,
  EmployeeRecord,
} from "@/lib/employees/types";

const INITIAL_STATE: EmployeeActionState = {};

interface DeleteEmployeeDialogProps {
  employee: EmployeeRecord | null;
  onClose: () => void;
  onDeleted: (employeeId: string, message: string) => void;
}

export function DeleteEmployeeDialog({
  employee,
  onClose,
  onDeleted,
}: DeleteEmployeeDialogProps) {
  const [state, formAction, isPending] = useActionState(
    deleteEmployeeAction,
    INITIAL_STATE,
  );
  const handledTimestampRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (
      state.deletedId &&
      state.timestamp &&
      state.timestamp !== handledTimestampRef.current
    ) {
      handledTimestampRef.current = state.timestamp;
      onDeleted(
        state.deletedId,
        state.success ?? "Employee deleted successfully.",
      );
      onClose();
    }
  }, [state, onDeleted, onClose]);

  useEffect(() => {
    if (!employee) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [employee, isPending, onClose]);

  if (!employee) return null;

  return (
    <div
      aria-labelledby="delete-employee-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171923]/45 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!isPending) onClose();
      }}
      role="dialog"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e3e6f0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80">
              <AlertTriangle size={18} />
            </span>
            <div>
              <h2
                className="text-base font-semibold text-[#1e222e]"
                id="delete-employee-title"
              >
                Delete Employee Record
              </h2>
              <p className="text-xs text-[#767c8c]">
                This action permanently removes the record.
              </p>
            </div>
          </div>
          <button
            aria-label="Close delete dialog"
            className="rounded-lg p-1.5 text-[#858a97] hover:bg-slate-100 hover:text-[#1e222e] disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-4">
          <div className="rounded-xl border border-[#eceef4] bg-[#f8f9fc] p-3.5 text-xs">
            <p className="font-semibold text-[#1e222e]">{employee.full_name}</p>
            <p className="mt-0.5 text-[#6e7484]">
              ID: <span className="font-mono">{employee.employee_code}</span>
              {employee.department_name ? ` · ${employee.department_name}` : ""}
            </p>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#646a78]">
            Are you sure you want to delete this employee? If they have existing
            attendance logs, leave requests, or direct reports, consider setting
            their status to <strong>Inactive</strong> or{" "}
            <strong>Terminated</strong> instead.
          </p>

          {state.error ? (
            <div
              aria-live="assertive"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-5 text-rose-800"
              role="alert"
            >
              {state.error}
            </div>
          ) : null}
        </div>

        <form
          action={formAction}
          className="flex items-center justify-end gap-2 border-t border-[#eceef4] bg-[#fbfcfe] px-6 py-4"
        >
          <input name="record_id" type="hidden" value={employee.id} />
          <button
            className="inline-flex h-9 items-center justify-center rounded-xl border border-[#dfe2ec] bg-white px-4 text-xs font-semibold text-[#4a5060] transition hover:bg-slate-50 disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-65"
            disabled={isPending}
            type="submit"
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Deleting…
              </>
            ) : (
              <>
                <Trash2 size={14} />
                Confirm Delete
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
