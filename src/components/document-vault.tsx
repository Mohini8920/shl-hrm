"use client";

import { useActionState, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import type { SelectOption } from "@/lib/hrm/modules";
import {
  deleteEmployeeDocument,
  saveEmployeeDocument,
  verifyEmployeeDocument,
  type DocumentActionState,
} from "@/app/(workspace)/documents/actions";

export type DocumentRow = {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_code: string;
  title: string;
  category: string;
  file_url: string | null;
  storage_path: string | null;
  mime_type: string | null;
  file_size: number | null;
  issue_date: string | null;
  expiry_date: string | null;
  verification_status: string;
  notes: string | null;
  created_at: string;
};

type DrawerState =
  | { open: false }
  | { open: true; mode: "view" | "edit" | "create"; doc?: DocumentRow };

const emptyState: DocumentActionState = {};

const CATEGORIES = [
  { value: "offer_letter", label: "Offer Letter" },
  { value: "id_proof", label: "ID Proof" },
  { value: "contract", label: "Contract / NDA" },
  { value: "tax_bank", label: "Tax & Bank" },
  { value: "certificate", label: "Certificate" },
  { value: "other", label: "Other" },
] as const;

const categoryLabels: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label]),
);

const verificationMeta: Record<
  string,
  { label: string; badge: string; dot: string }
> = {
  verified: {
    label: "Verified",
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
};

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 10);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatBytes(bytes: number | null | undefined) {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function expiryState(expiryDate: string | null | undefined): "expired" | "soon" | "ok" {
  if (!expiryDate) return "ok";
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(`${expiryDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(exp.getTime())) return "ok";
  const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "expired";
  if (diffDays <= 30) return "soon";
  return "ok";
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/);
  return (
    `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "EM"
  );
}

function isImageDoc(doc: DocumentRow) {
  if (doc.mime_type?.startsWith("image/")) return true;
  return Boolean(doc.file_url?.match(/\.(png|jpe?g|webp|gif)(\?|$)/i));
}

function isPdfDoc(doc: DocumentRow) {
  if (doc.mime_type === "application/pdf") return true;
  return Boolean(doc.file_url?.match(/\.pdf(\?|$)/i));
}

function ActionMessage({ state }: { state: DocumentActionState }) {
  if (state.error) {
    return (
      <div
        aria-live="polite"
        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
        role="alert"
      >
        {state.error}
      </div>
    );
  }
  if (state.success) {
    return (
      <div
        aria-live="polite"
        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
        role="status"
      >
        {state.success}
      </div>
    );
  }
  return null;
}

function DeleteDocumentForm({
  doc,
  onDeleted,
}: {
  doc: DocumentRow;
  onDeleted?: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(deleteEmployeeDocument, emptyState);

  if (!confirming) {
    return (
      <button
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
        onClick={() => setConfirming(true)}
        type="button"
      >
        <Trash2 size={13} /> Delete
      </button>
    );
  }

  return (
    <form
      action={async (fd) => {
        await action(fd);
        onDeleted?.();
      }}
      className="inline-flex items-center gap-2"
    >
      <input name="record_id" type="hidden" value={doc.id} />
      {doc.storage_path && (
        <input name="storage_path" type="hidden" value={doc.storage_path} />
      )}
      {state.error && (
        <span className="text-[11px] text-rose-700" role="alert">
          {state.error}
        </span>
      )}
      <button
        className="h-8 rounded-lg border border-[#e2e4ea] bg-white px-2.5 text-xs font-medium text-[#525866] hover:bg-[#f6f7f9]"
        onClick={() => setConfirming(false)}
        type="button"
      >
        Cancel
      </button>
      <button
        className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Deleting..." : "Confirm delete"}
      </button>
    </form>
  );
}

function VerifyActions({ doc }: { doc: DocumentRow }) {
  const [state, action, pending] = useActionState(verifyEmployeeDocument, emptyState);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <form action={action}>
          <input name="record_id" type="hidden" value={doc.id} />
          <input name="verification_status" type="hidden" value="verified" />
          <button
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
            disabled={pending || doc.verification_status === "verified"}
            type="submit"
          >
            <CheckCircle2 size={13} /> Mark verified
          </button>
        </form>
        <form action={action}>
          <input name="record_id" type="hidden" value={doc.id} />
          <input name="verification_status" type="hidden" value="rejected" />
          <button
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-800 transition hover:bg-rose-100 disabled:opacity-50"
            disabled={pending || doc.verification_status === "rejected"}
            type="submit"
          >
            <XCircle size={13} /> Reject
          </button>
        </form>
        {doc.verification_status !== "pending" && (
          <form action={action}>
            <input name="record_id" type="hidden" value={doc.id} />
            <input name="verification_status" type="hidden" value="pending" />
            <button
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e2e4ea] bg-white px-3 text-xs font-medium text-[#525866] transition hover:bg-[#f6f7f9] disabled:opacity-50"
              disabled={pending}
              type="submit"
            >
              Reset pending
            </button>
          </form>
        )}
      </div>
      <ActionMessage state={state} />
    </div>
  );
}

function DocumentForm({
  mode,
  doc,
  employees,
  onCancel,
}: {
  mode: "create" | "edit";
  doc?: DocumentRow;
  employees: SelectOption[];
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(saveEmployeeDocument, emptyState);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-[#e2e4ea] bg-white px-3 text-sm text-[#14171f] outline-none transition focus:border-[#514ed5] focus:ring-2 focus:ring-[#514ed5]/10";
  const labelClass = "block text-xs font-medium text-[#525866]";

  return (
    <form action={action} className="flex h-full flex-col justify-between">
      <div className="space-y-5 pb-6">
        {mode === "edit" && doc && (
          <input name="record_id" type="hidden" value={doc.id} />
        )}

        {/* Animated Dropzone */}
        <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfcfa] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="mb-3 border-b border-[#eceae2] pb-2.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
              Section 01 · Document File & Details
            </p>
            <h3 className="mt-0.5 text-sm font-semibold text-[#14171f]">
              Upload or Link Record
            </h3>
          </div>

          <label
            className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-all duration-200 ${
              dragging
                ? "scale-[1.01] border-[#514ed5] bg-[#f3f2ff]"
                : "border-[#d8dae3] bg-white hover:border-[#514ed5]/60 hover:bg-[#fafafe]"
            }`}
            onDragLeave={() => setDragging(false)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) setSelectedFile(file);
            }}
          >
            <input
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              className="sr-only"
              name="file"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              type="file"
            />
            <span className="flex size-10 items-center justify-center rounded-xl border border-[#e4e6ec] bg-[#f6f7fb] text-[#514ed5] transition-transform duration-200 group-hover:-translate-y-0.5">
              <UploadCloud size={18} />
            </span>
            {selectedFile ? (
              <div className="mt-2.5">
                <p className="text-xs font-semibold text-[#14171f]">
                  {selectedFile.name}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#7d828f]">
                  {formatBytes(selectedFile.size)} · Click to replace
                </p>
              </div>
            ) : (
              <div className="mt-2.5">
                <p className="text-xs font-medium text-[#14171f]">
                  Drop a PDF or image here, or{" "}
                  <span className="text-[#514ed5] underline">browse</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#858a97]">
                  PDF, PNG, JPG, WEBP up to 10 MB
                </p>
              </div>
            )}
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={`${labelClass} sm:col-span-2`}>
              Or paste external document URL
              <input
                className={inputClass}
                defaultValue={doc?.file_url ?? ""}
                maxLength={1000}
                name="file_url"
                placeholder="https://drive.google.com/..."
                type="url"
              />
            </label>

            <label className={`${labelClass} sm:col-span-2`}>
              Document title *
              <input
                className={inputClass}
                defaultValue={doc?.title ?? ""}
                maxLength={160}
                name="title"
                placeholder="Signed Offer Letter — 2026"
                required
              />
            </label>

            <label className={labelClass}>
              Employee *
              <select
                className={inputClass}
                defaultValue={doc?.employee_id ?? ""}
                name="employee_id"
                required
              >
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp.value} value={emp.value}>
                    {emp.label}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Category *
              <select
                className={inputClass}
                defaultValue={doc?.category ?? "offer_letter"}
                name="category"
                required
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Dates & Status */}
        <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfcfa] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="mb-3 border-b border-[#eceae2] pb-2.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
              Section 02 · Validity & Verification
            </p>
            <h3 className="mt-0.5 text-sm font-semibold text-[#14171f]">
              Dates & Notes
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Issue date
              <input
                className={inputClass}
                defaultValue={doc?.issue_date?.slice(0, 10) ?? ""}
                name="issue_date"
                type="date"
              />
            </label>

            <label className={labelClass}>
              Expiry date
              <input
                className={inputClass}
                defaultValue={doc?.expiry_date?.slice(0, 10) ?? ""}
                name="expiry_date"
                type="date"
              />
            </label>

            <label className={`${labelClass} sm:col-span-2`}>
              Verification status
              <select
                className={inputClass}
                defaultValue={doc?.verification_status ?? "pending"}
                name="verification_status"
              >
                <option value="pending">Pending review</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>

            <label className={`${labelClass} sm:col-span-2`}>
              Notes
              <textarea
                className="mt-1.5 min-h-20 w-full rounded-lg border border-[#e2e4ea] bg-white px-3 py-2 text-sm text-[#14171f] outline-none transition focus:border-[#514ed5] focus:ring-2 focus:ring-[#514ed5]/10"
                defaultValue={doc?.notes ?? ""}
                maxLength={2000}
                name="notes"
                placeholder="Optional verification remarks or document reference..."
              />
            </label>
          </div>
        </div>

        <ActionMessage state={state} />
      </div>

      {/* Sticky Footer */}
      <div className="sticky bottom-0 -mx-6 flex items-center justify-end gap-3 border-t border-[#e6e4dd] bg-white px-6 py-4">
        <button
          className="h-10 rounded-lg border border-[#e2e4ea] bg-white px-4 text-sm font-medium text-[#3b404b] transition hover:bg-[#f6f7f9]"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="h-10 rounded-lg bg-[#14171f] px-5 text-sm font-medium text-white shadow-xs transition hover:bg-[#262b38] disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending
            ? "Saving..."
            : mode === "edit"
              ? "Save changes"
              : "Save document"}
        </button>
      </div>
    </form>
  );
}

function DocumentDossierView({
  doc,
  onEdit,
  onDeleted,
}: {
  doc: DocumentRow;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const status = verificationMeta[doc.verification_status] ?? verificationMeta.pending;
  const expStatus = expiryState(doc.expiry_date);
  const sizeLabel = formatBytes(doc.file_size);

  return (
    <div className="space-y-5">
      {/* Daybook Paper Dossier */}
      <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfcfa] p-6 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eceae2] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#e2e4ea] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#525866]">
                DOC // {doc.employee_code || "EMP"} ·{" "}
                {(categoryLabels[doc.category] ?? doc.category).toUpperCase()}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badge}`}
              >
                <span className={`size-1.5 rounded-full ${status.dot}`} />
                {status.label}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#14171f]">
              {doc.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#646a78]">
              {doc.employee_name}
              {sizeLabel ? ` · ${sizeLabel}` : ""}
            </p>
          </div>

          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e2e4ea] bg-white px-3.5 text-xs font-medium text-[#14171f] transition hover:border-[#514ed5]/40 hover:text-[#514ed5]"
            onClick={onEdit}
            type="button"
          >
            <Pencil size={13} /> Edit
          </button>
        </div>

        {/* Inline Preview */}
        {doc.file_url ? (
          <div className="border-b border-[#eceae2] py-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
                Document Preview
              </p>
              <a
                className="inline-flex items-center gap-1 text-xs font-medium text-[#514ed5] hover:underline"
                href={doc.file_url}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open original <ExternalLink size={12} />
              </a>
            </div>
            {isImageDoc(doc) ? (
              <div className="overflow-hidden rounded-lg border border-[#e2e4ea] bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={doc.title}
                  className="max-h-72 w-full rounded object-contain"
                  src={doc.file_url}
                />
              </div>
            ) : isPdfDoc(doc) ? (
              <iframe
                className="h-72 w-full rounded-lg border border-[#e2e4ea] bg-white"
                src={doc.file_url}
                title={doc.title}
              />
            ) : (
              <a
                className="flex items-center justify-between rounded-lg border border-[#e2e4ea] bg-white px-4 py-3 text-sm font-medium text-[#14171f] transition hover:border-[#514ed5]/50"
                href={doc.file_url}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <FileText className="shrink-0 text-[#514ed5]" size={16} />
                  <span className="truncate">{doc.file_url}</span>
                </span>
                <ExternalLink className="shrink-0 text-[#7d828f]" size={14} />
              </a>
            )}
          </div>
        ) : (
          <div className="border-b border-[#eceae2] py-4">
            <p className="text-xs text-[#7d828f]">
              No file or URL attached to this record yet.
            </p>
          </div>
        )}

        {/* Metadata Ledger */}
        <div className="border-b border-[#eceae2] py-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
            Metadata Ledger
          </p>
          <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#7d828f]">Issue Date</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-mono text-sm font-medium text-[#14171f]">
                <Calendar size={13} className="text-[#7d828f]" />
                {formatDate(doc.issue_date)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#7d828f]">Expiry Date</dt>
              <dd className="mt-1 flex items-center gap-2 font-mono text-sm font-medium text-[#14171f]">
                <Clock size={13} className="text-[#7d828f]" />
                {formatDate(doc.expiry_date)}
                {expStatus === "expired" && (
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-rose-800">
                    Expired
                  </span>
                )}
                {expStatus === "soon" && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-800">
                    Expiring soon
                  </span>
                )}
              </dd>
            </div>
          </dl>
          {doc.notes && (
            <div className="mt-4 rounded-lg border border-[#eceae2] bg-white p-3">
              <p className="text-[11px] font-medium text-[#7d828f]">Notes</p>
              <p className="mt-1 text-xs leading-relaxed text-[#3b404b]">
                {doc.notes}
              </p>
            </div>
          )}
        </div>

        {/* Verification Actions */}
        <div className="pt-5">
          <p className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
            HR Verification
          </p>
          <VerifyActions doc={doc} />
        </div>
      </div>

      {/* Delete Bar */}
      <div className="flex items-center justify-between rounded-xl border border-[#e7e8ee] bg-white px-4 py-3">
        <div>
          <p className="text-xs font-medium text-[#14171f]">Remove document</p>
          <p className="text-xs text-[#7d828f]">
            Deletes the record and any uploaded file from storage.
          </p>
        </div>
        <DeleteDocumentForm doc={doc} onDeleted={onDeleted} />
      </div>
    </div>
  );
}

export function DocumentVault({
  documents,
  employees,
}: {
  documents: DocumentRow[];
  employees: SelectOption[];
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [drawer, setDrawer] = useState<DrawerState>({ open: false });

  const stats = useMemo(() => {
    const total = documents.length;
    const verified = documents.filter(
      (d) => d.verification_status === "verified",
    ).length;
    const pending = documents.filter(
      (d) => d.verification_status === "pending",
    ).length;
    const expiring = documents.filter((d) => {
      const s = expiryState(d.expiry_date);
      return s === "expired" || s === "soon";
    }).length;
    return { total, verified, pending, expiring };
  }, [documents]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (categoryFilter !== "all" && doc.category !== categoryFilter) {
        return false;
      }
      if (employeeFilter && doc.employee_id !== employeeFilter) {
        return false;
      }
      if (statusFilter && doc.verification_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        doc.title,
        doc.employee_name,
        doc.employee_code,
        categoryLabels[doc.category] ?? doc.category,
        doc.notes ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [documents, query, categoryFilter, employeeFilter, statusFilter]);

  const hasFilters = Boolean(
    query || categoryFilter !== "all" || employeeFilter || statusFilter,
  );

  return (
    <main className="mx-auto max-w-[1160px] space-y-6 px-5 py-7 sm:px-8">
      {/* Boardroom Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
            SHL Workforce · Document Vault
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#14171f]">
            Employee Documents
          </h1>
          <p className="mt-0.5 text-sm text-[#646a78]">
            Store, verify, and track offer letters, ID proofs, contracts, and compliance files.
          </p>
        </div>

        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#14171f] px-4 text-sm font-medium text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#262b38]"
          onClick={() => setDrawer({ open: true, mode: "create" })}
          type="button"
        >
          <Plus size={16} />
          Upload document
        </button>
      </header>

      {/* Boardroom KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e4e6ec] bg-white p-4 transition hover:border-[#cfd3df]">
          <div className="flex items-center justify-between text-xs font-medium text-[#646a78]">
            <span>Total documents</span>
            <FolderOpen className="text-[#514ed5]" size={15} />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tabular-nums text-[#14171f]">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-[#858a97]">Stored across organization</p>
        </div>

        <div className="rounded-xl border border-[#e4e6ec] bg-white p-4 transition hover:border-[#cfd3df]">
          <div className="flex items-center justify-between text-xs font-medium text-[#646a78]">
            <span>Verified</span>
            <FileCheck2 className="text-emerald-600" size={15} />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tabular-nums text-[#14171f]">
            {stats.verified}
          </p>
          <p className="mt-1 text-xs text-[#858a97]">Approved HR records</p>
        </div>

        <div className="rounded-xl border border-[#e4e6ec] bg-white p-4 transition hover:border-[#cfd3df]">
          <div className="flex items-center justify-between text-xs font-medium text-[#646a78]">
            <span>Pending review</span>
            <Clock className="text-amber-600" size={15} />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tabular-nums text-[#14171f]">
            {stats.pending}
          </p>
          <p className="mt-1 text-xs text-[#858a97]">Awaiting verification</p>
        </div>

        <div className="rounded-xl border border-[#e4e6ec] bg-white p-4 transition hover:border-[#cfd3df]">
          <div className="flex items-center justify-between text-xs font-medium text-[#646a78]">
            <span>Expiring / Expired</span>
            <ShieldAlert className="text-rose-600" size={15} />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-semibold tabular-nums text-[#14171f]">
            {stats.expiring}
          </p>
          <p className="mt-1 text-xs text-[#858a97]">Within 30 days or past due</p>
        </div>
      </section>

      {/* Category Switcher Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          className={`h-8 rounded-full px-3.5 text-xs font-medium transition ${
            categoryFilter === "all"
              ? "bg-[#14171f] text-white"
              : "border border-[#e4e6ec] bg-white text-[#525866] hover:bg-[#f6f7f9]"
          }`}
          onClick={() => setCategoryFilter("all")}
          type="button"
        >
          All ({documents.length})
        </button>
        {CATEGORIES.map((cat) => {
          const count = documents.filter((d) => d.category === cat.value).length;
          const active = categoryFilter === cat.value;
          return (
            <button
              className={`h-8 rounded-full px-3.5 text-xs font-medium transition ${
                active
                  ? "bg-[#14171f] text-white"
                  : "border border-[#e4e6ec] bg-white text-[#525866] hover:bg-[#f6f7f9]"
              }`}
              key={cat.value}
              onClick={() => setCategoryFilter(cat.value)}
              type="button"
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Vault Table Card */}
      <section className="overflow-hidden rounded-xl border border-[#e4e6ec] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceef4] bg-[#fafbfc] px-4 py-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#8e93a0]"
              size={15}
            />
            <input
              aria-label="Search documents"
              className="h-9 w-full rounded-lg border border-[#e2e4ea] bg-white pr-3 pl-9 text-sm text-[#14171f] outline-none transition focus:border-[#514ed5]"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, employee, ID..."
              value={query}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by employee"
              className="h-9 rounded-lg border border-[#e2e4ea] bg-white px-2.5 text-xs font-medium text-[#3b404b] outline-none focus:border-[#514ed5]"
              onChange={(e) => setEmployeeFilter(e.target.value)}
              value={employeeFilter}
            >
              <option value="">All employees</option>
              {employees.map((emp) => (
                <option key={emp.value} value={emp.value}>
                  {emp.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by verification status"
              className="h-9 rounded-lg border border-[#e2e4ea] bg-white px-2.5 text-xs font-medium text-[#3b404b] outline-none focus:border-[#514ed5]"
              onChange={(e) => setStatusFilter(e.target.value)}
              value={statusFilter}
            >
              <option value="">All statuses</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>

            {hasFilters && (
              <button
                className="h-9 rounded-lg px-2.5 text-xs font-medium text-[#514ed5] transition hover:bg-[#f3f2ff]"
                onClick={() => {
                  setQuery("");
                  setCategoryFilter("all");
                  setEmployeeFilter("");
                  setStatusFilter("");
                }}
                type="button"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#eceef4] bg-white text-[11px] font-semibold uppercase tracking-wider text-[#7d828f]">
              <tr>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f2f7]">
              {filtered.length === 0 ? (
                <tr>
                  <td className="px-4 py-12 text-center" colSpan={6}>
                    <div className="mx-auto max-w-md">
                      <p className="text-sm font-medium text-[#14171f]">
                        {documents.length === 0
                          ? "No employee documents uploaded yet"
                          : "No documents match your filters"}
                      </p>
                      <p className="mt-1 text-xs text-[#7d828f]">
                        {documents.length === 0
                          ? "Upload offer letters, ID proofs, or contracts to build the SHL document vault."
                          : "Try adjusting your search query or category filters."}
                      </p>
                      {documents.length === 0 && (
                        <button
                          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#14171f] px-3.5 text-xs font-medium text-white transition hover:bg-[#262b38]"
                          onClick={() => setDrawer({ open: true, mode: "create" })}
                          type="button"
                        >
                          <Plus size={14} /> Upload first document
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((doc) => {
                  const status =
                    verificationMeta[doc.verification_status] ??
                    verificationMeta.pending;
                  const exp = expiryState(doc.expiry_date);
                  const sizeLabel = formatBytes(doc.file_size);

                  return (
                    <tr
                      className="group cursor-pointer transition-colors hover:bg-[#f8f9fc]"
                      key={doc.id}
                      onClick={() =>
                        setDrawer({ open: true, mode: "view", doc })
                      }
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#e4e6ec] bg-[#fcfcfa] text-[#514ed5]">
                            <FileText size={16} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#14171f]">
                              {doc.title}
                            </p>
                            <p className="truncate font-mono text-[11px] text-[#7d828f]">
                              {sizeLabel ?? (doc.file_url ? "External link" : "Metadata only")}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-[#e4e6ec] bg-[#f6f7fb] text-[11px] font-semibold text-[#514ed5]">
                            {initialsFor(doc.employee_name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#181b22]">
                              {doc.employee_name}
                            </p>
                            <p className="font-mono text-[11px] text-[#7d828f]">
                              {doc.employee_code}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="rounded border border-[#e4e6ec] bg-[#fafbfc] px-2 py-0.5 text-xs font-medium text-[#4b505d]">
                          {categoryLabels[doc.category] ?? doc.category}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-[#525866]">
                        <div className="flex items-center gap-1.5">
                          <span>{formatDate(doc.expiry_date)}</span>
                          {exp === "expired" && (
                            <AlertTriangle
                              aria-label="Expired"
                              className="text-rose-600"
                              size={13}
                            />
                          )}
                          {exp === "soon" && (
                            <AlertTriangle
                              aria-label="Expiring soon"
                              className="text-amber-600"
                              size={13}
                            />
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badge}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${status.dot}`}
                          />
                          {status.label}
                        </span>
                      </td>

                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1 opacity-80 transition group-hover:opacity-100">
                          <button
                            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#525866] transition hover:bg-white hover:text-[#514ed5]"
                            onClick={() =>
                              setDrawer({ open: true, mode: "edit", doc })
                            }
                            type="button"
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#eceef4] bg-[#fafbfc] px-4 py-2.5 text-xs text-[#7d828f]">
          <span>
            Showing <strong className="font-medium text-[#14171f]">{filtered.length}</strong> of{" "}
            <strong className="font-medium text-[#14171f]">{documents.length}</strong> documents
          </span>
          <span className="font-mono text-[11px]">Click any row to open Daybook preview</span>
        </div>
      </section>

      {/* Daybook Slide-Over Drawer */}
      {drawer.open && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex justify-end bg-[#14171f]/30 backdrop-blur-[1px] transition-opacity"
          onClick={() => setDrawer({ open: false })}
          role="dialog"
        >
          <div
            className="flex h-full w-full max-w-xl flex-col border-l border-[#e4e6ec] bg-[#f7f7f5] shadow-2xl transition-transform duration-200 ease-out"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e6e4dd] bg-white px-6 py-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#7d828f]">
                  {drawer.mode === "create"
                    ? "New Document Record"
                    : drawer.mode === "edit"
                      ? "Edit Document Record"
                      : "Daybook Document Sheet"}
                </p>
                <h2 className="text-base font-semibold text-[#14171f]">
                  {drawer.mode === "create"
                    ? "Upload employee document"
                    : drawer.doc?.title ?? "Document details"}
                </h2>
              </div>

              <button
                aria-label="Close drawer"
                className="flex size-8 items-center justify-center rounded-lg border border-[#e4e6ec] bg-white text-[#525866] transition hover:bg-[#f6f7f9] hover:text-[#14171f]"
                onClick={() => setDrawer({ open: false })}
                type="button"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {drawer.mode === "view" && drawer.doc ? (
                <DocumentDossierView
                  doc={drawer.doc}
                  onDeleted={() => setDrawer({ open: false })}
                  onEdit={() =>
                    setDrawer({ open: true, mode: "edit", doc: drawer.doc })
                  }
                />
              ) : (
                <DocumentForm
                  employees={employees}
                  key={`${drawer.mode}-${drawer.doc?.id ?? "new"}`}
                  mode={drawer.mode === "edit" ? "edit" : "create"}
                  onCancel={() => {
                    if (drawer.mode === "edit" && drawer.doc) {
                      setDrawer({ open: true, mode: "view", doc: drawer.doc });
                    } else {
                      setDrawer({ open: false });
                    }
                  }}
                  doc={drawer.doc}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
