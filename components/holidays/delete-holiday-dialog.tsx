"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";
import { deleteHolidayAction } from "@/app/(workspace)/holidays/actions";
import { formatReadableDate } from "@/lib/holidays/date-utils";
import type { HolidayRecord } from "@/lib/holidays/types";

interface DeleteHolidayDialogProps {
  holiday: HolidayRecord | null;
  onClose: () => void;
  onDeleted: (deletedId: string, message: string) => void;
}

export function DeleteHolidayDialog({
  holiday,
  onClose,
  onDeleted,
}: DeleteHolidayDialogProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!holiday) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [holiday, isPending, onClose]);

  if (!holiday) return null;

  const handleConfirmDelete = () => {
    if (submittingRef.current || isPending) return;
    setErrorMessage(null);
    submittingRef.current = true;

    const formData = new FormData();
    formData.set("record_id", holiday.id);

    startTransition(async () => {
      try {
        const result = await deleteHolidayAction({}, formData);
        if (result.error || !result.deletedId) {
          setErrorMessage(result.error ?? "Could not remove holiday.");
          return;
        }
        onDeleted(result.deletedId, result.success ?? "Holiday deleted.");
      } catch {
        setErrorMessage("Could not delete holiday due to a network error.");
      } finally {
        submittingRef.current = false;
      }
    });
  };

  return (
    <div
      aria-describedby="delete-holiday-desc"
      aria-labelledby="delete-holiday-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
      role="alertdialog"
    >
      <div className="shl-modal-enter w-full max-w-md overflow-hidden rounded-3xl border border-white/90 bg-white/95 shadow-[0_28px_70px_-20px_rgba(15,23,42,0.4)] ring-1 ring-slate-900/[0.06] backdrop-blur-2xl">
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-red-700"
          >
            <AlertTriangle size={20} strokeWidth={1.9} />
          </span>
          <button
            aria-label="Close confirmation dialog"
            className="flex size-8 items-center justify-center rounded-full border border-slate-900/[0.08] bg-white text-[#5d6475] transition hover:text-[#181b25] disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        <div className="px-6 pb-5 pt-4">
          <h2
            className="text-lg font-semibold tracking-[-0.02em] text-[#151925]"
            id="delete-holiday-title"
          >
            Delete holiday?
          </h2>
          <p
            className="mt-2 text-sm leading-6 text-[#5d6475]"
            id="delete-holiday-desc"
          >
            Are you sure you want to permanently remove{" "}
            <span className="font-semibold text-[#151925]">{holiday.name}</span>{" "}
            ({formatReadableDate(holiday.holiday_date)}) from the calendar?
            {holiday.is_recurring
              ? " All future annual occurrences of this recurring holiday will also be removed."
              : " This action cannot be undone."}
          </p>

          {errorMessage && (
            <p
              aria-live="polite"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-900/[0.06] bg-slate-50/75 px-6 py-4">
          <button
            className="inline-flex h-9 items-center rounded-xl border border-slate-900/[0.1] bg-white px-4 text-xs font-semibold text-[#394050] shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending}
            onClick={handleConfirmDelete}
            type="button"
          >
            {isPending ? (
              <Loader2 className="animate-spin" size={14} />
            ) : (
              <Trash2 size={13} />
            )}
            <span>{isPending ? "Deleting…" : "Delete Holiday"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
