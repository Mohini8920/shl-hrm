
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

  // Explicitly ensure the normalized state cannot be null.
  const currentState: NonNullable<typeof state> =
    state ?? (INITIAL_STATE as NonNullable<typeof state>);

  const handledTimestampRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (
      currentState.deletedId &&
      currentState.timestamp &&
      currentState.timestamp !== handledTimestampRef.current
    ) {
      handledTimestampRef.current = currentState.timestamp;

      onDeleted(
        currentState.deletedId,
        currentState.success ?? "Employee deleted successfully.",
      );

      onClose();
    }
  }, [currentState, onDeleted, onClose]);

  useEffect(() => {
    if (!employee) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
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
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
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
            className="rounded-lg p-2 text-[#858a97] transition hover:bg-[#f3f4f7] hover:text-[#252833] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </div>

        {/* Employee details */}
        <div className="px-6 py-4">
          <div className="rounded-xl border border-[#e7e8ee] bg-[#f8f9fc] p-4">
            <p className="text-sm font-semibold text-[#252833]">
              {employee.full_name}
            </p>

            <p className="mt-1 text-xs text-[#767c8c]">
              ID: <span>{employee.employee_code}</span>
              {employee.department_name
                ? ` · ${employee.department_name}`
                : ""}
            </p>
          </div>

          <p className="mt-4 text-sm leading-6 text-[#626878]">
            Are you sure you want to delete this employee record? This
            operation cannot be undone. Consider setting the employee status
            to Inactive or Terminated instead.
          </p>

          {/* Action error */}
          {currentState.error ? (
            <div
              aria-live="assertive"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
              role="alert"
            >
              {currentState.error}
            </div>
          ) : null}
        </div>

        {/* Footer actions */}
        <form
          action={formAction}
          className="flex items-center justify-end gap-3 border-t border-[#e7e8ee] bg-[#fafbfc] px-6 py-4"
        >
          <input
            name="record_id"
            type="hidden"
            value={employee.id}
          />

          <button
            className="rounded-lg border border-[#e3e6f0] bg-white px-4 py-2 text-sm font-medium text-[#626878] transition hover:bg-[#f3f4f7] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>

          <button
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending}
            type="submit"
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin" size={15} />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 size={15} />
                Confirm Delete
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
