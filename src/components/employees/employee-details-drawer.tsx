"use client";

import { useEffect } from "react";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Copy,
  FileText,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  EMPLOYEE_STATUS_META,
  EMPLOYMENT_TYPE_META,
  type EmployeeRecord,
} from "@/lib/employees/types";
import {
  calculateTenureLabel,
  formatDateOnly,
  formatRelativeTimestamp,
} from "@/lib/employees/utils";
import { EmployeeAvatar } from "./employee-avatar";

interface EmployeeDetailsDrawerProps {
  employee: EmployeeRecord | null;
  allEmployees: EmployeeRecord[];
  todayIso: string;
  canManage: boolean;
  onClose: () => void;
  onEdit: (employee: EmployeeRecord) => void;
  onDelete: (employee: EmployeeRecord) => void;
  onSelectEmployee: (employee: EmployeeRecord) => void;
}

export function EmployeeDetailsDrawer({
  employee,
  allEmployees,
  todayIso,
  canManage,
  onClose,
  onEdit,
  onDelete,
  onSelectEmployee,
}: EmployeeDetailsDrawerProps) {
  const [copiedField, setCopiedField] = useState<"id" | "email" | null>(null);

  useEffect(() => {
    if (!employee) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [employee, onClose]);

  if (!employee) return null;

  const statusMeta = EMPLOYEE_STATUS_META[employee.status];
  const typeMeta = EMPLOYMENT_TYPE_META[employee.employment_type];
  const tenure = calculateTenureLabel(employee.hire_date, todayIso);
  const managerRecord = employee.manager_id
    ? allEmployees.find((e) => e.id === employee.manager_id) ?? null
    : null;
  const directReports = allEmployees.filter(
    (e) => e.manager_id === employee.id,
  );

  const copyText = async (text: string, field: "id" | "email") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      aria-labelledby="employee-profile-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end bg-[#171923]/35 backdrop-blur-[2px] transition-opacity"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl ring-1 ring-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner & Header */}
        <div className="relative overflow-hidden border-b border-[#A6DDE0]/55 bg-gradient-to-br from-[#EAF9F6] via-white to-[#A6DDE0]/30 px-6 pb-5 pt-6">
          <button
            aria-label="Close employee profile"
            className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-lg border border-[#e4e7f0] bg-white/90 text-[#646a78] transition hover:bg-slate-100 hover:text-[#1e222e]"
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>

          <div className="flex items-start gap-4 pr-10">
            <EmployeeAvatar
              avatarUrl={employee.avatar_url}
              firstName={employee.first_name}
              lastName={employee.last_name}
              seed={employee.employee_code || employee.id}
              showStatusDot
              size="xl"
              status={employee.status}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md border border-[#dfe2ef] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3f4455]">
                  {employee.employee_code}
                  <button
                    aria-label="Copy Employee ID"
                    className="ml-0.5 text-[#4c6b7a] hover:text-[#286B85]"
                    onClick={() => copyText(employee.employee_code, "id")}
                    title="Copy Employee ID"
                    type="button"
                  >
                    {copiedField === "id" ? (
                      <Check size={11} className="text-emerald-600" />
                    ) : (
                      <Copy size={11} />
                    )}
                  </button>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                >
                  <span
                    className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
                  />
                  {statusMeta.label}
                </span>
              </div>

              <h2
                className="mt-2 truncate text-xl font-semibold tracking-tight text-[#1e222e]"
                id="employee-profile-title"
              >
                {employee.full_name}
              </h2>
              <p className="mt-0.5 text-sm text-[#666d7e]">
                {employee.designation_title || "No designation assigned"}
                {employee.department_name
                  ? ` · ${employee.department_name}`
                  : ""}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${typeMeta.badgeClass}`}
                >
                  {typeMeta.label}
                </span>
                {employee.hire_date ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#e6e8f0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5c6273]">
                    <Calendar size={11} className="text-[#858a97]" />
                    Tenure: {tenure}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Profile Sections */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Contact Information */}
          <section className="rounded-2xl border border-[#eceef4] bg-[#fbfcfe] p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
              Contact Details
            </h3>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#737989]">
                  <Mail size={14} className="text-[#9197a6]" />
                  Email
                </dt>
                <dd className="flex min-w-0 items-center gap-1.5 font-medium text-[#232735]">
                  {employee.email ? (
                    <>
                      <a
                        className="truncate text-xs text-[#286B85] hover:text-[#111D2D] hover:underline"
                        href={`mailto:${employee.email}`}
                      >
                        {employee.email}
                      </a>
                      <button
                        aria-label="Copy email address"
                        className="rounded p-1 text-[#858a97] hover:bg-slate-200/60 hover:text-[#232735]"
                        onClick={() => copyText(employee.email ?? "", "email")}
                        type="button"
                      >
                        {copiedField === "email" ? (
                          <Check size={12} className="text-emerald-600" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-[#949aa8]">Not provided</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-xs text-[#737989]">
                  <Phone size={14} className="text-[#9197a6]" />
                  Phone
                </dt>
                <dd className="text-xs font-medium text-[#232735]">
                  {employee.phone ? (
                    <a
                      className="hover:text-[#286B85] hover:underline"
                      href={`tel:${employee.phone}`}
                    >
                      {employee.phone}
                    </a>
                  ) : (
                    <span className="text-[#949aa8]">Not provided</span>
                  )}
                </dd>
              </div>
              {employee.work_location ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-xs text-[#737989]">
                    <MapPin size={14} className="text-[#9197a6]" />
                    Work Location
                  </dt>
                  <dd className="text-xs font-medium text-[#232735]">
                    {employee.work_location}
                  </dd>
                </div>
              ) : null}
              {employee.address ? (
                <div className="border-t border-[#eef0f6] pt-2.5">
                  <dt className="flex items-center gap-2 text-xs text-[#737989]">
                    <MapPin size={14} className="text-[#9197a6]" />
                    Address
                  </dt>
                  <dd className="mt-1 text-xs leading-5 text-[#343947]">
                    {employee.address}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          {/* Organization & Reporting */}
          <section className="rounded-2xl border border-[#eceef4] bg-white p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
              Organization & Employment
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-3.5 text-xs">
              <div className="rounded-xl bg-[#f8f9fc] p-3">
                <dt className="flex items-center gap-1.5 text-[11px] text-[#7f8594]">
                  <Building2 size={12} />
                  Department
                </dt>
                <dd className="mt-1 font-semibold text-[#1e222e]">
                  {employee.department_name || "Unassigned"}
                </dd>
              </div>
              <div className="rounded-xl bg-[#f8f9fc] p-3">
                <dt className="flex items-center gap-1.5 text-[11px] text-[#7f8594]">
                  <Briefcase size={12} />
                  Designation
                </dt>
                <dd className="mt-1 font-semibold text-[#1e222e]">
                  {employee.designation_title || "Not assigned"}
                </dd>
              </div>
              <div className="rounded-xl bg-[#f8f9fc] p-3">
                <dt className="flex items-center gap-1.5 text-[11px] text-[#7f8594]">
                  <Calendar size={12} />
                  Joining Date
                </dt>
                <dd className="mt-1 font-semibold text-[#1e222e]">
                  {formatDateOnly(employee.hire_date)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#f8f9fc] p-3">
                <dt className="flex items-center gap-1.5 text-[11px] text-[#7f8594]">
                  <BadgeCheck size={12} />
                  Employment Type
                </dt>
                <dd className="mt-1 font-semibold text-[#1e222e]">
                  {typeMeta.label}
                </dd>
              </div>
            </dl>

            {/* Reporting Manager */}
            <div className="mt-3.5 rounded-xl border border-[#eef0f6] bg-[#fbfcfe] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#7f8594]">
                <UserCheck size={12} />
                Reporting Manager
              </p>
              {managerRecord ? (
                <button
                  className="mt-2 flex w-full items-center gap-2.5 rounded-lg p-1 text-left transition hover:bg-white"
                  onClick={() => onSelectEmployee(managerRecord)}
                  type="button"
                >
                  <EmployeeAvatar
                    avatarUrl={managerRecord.avatar_url}
                    firstName={managerRecord.first_name}
                    lastName={managerRecord.last_name}
                    seed={managerRecord.employee_code || managerRecord.id}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#286B85]">
                      {managerRecord.full_name}
                    </p>
                    <p className="truncate text-[11px] text-[#7f8594]">
                      {managerRecord.employee_code}
                      {managerRecord.designation_title
                        ? ` · ${managerRecord.designation_title}`
                        : ""}
                    </p>
                  </div>
                </button>
              ) : (
                <p className="mt-1 text-xs font-medium text-[#949aa8]">
                  No reporting manager assigned
                </p>
              )}
            </div>

            {/* Direct Reports */}
            {directReports.length > 0 ? (
              <div className="mt-3 rounded-xl border border-[#eef0f6] bg-[#fbfcfe] p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#7f8594]">
                  <Users size={12} />
                  Direct Reports ({directReports.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {directReports.map((rep) => (
                    <button
                      key={rep.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#A6DDE0]/75 bg-white px-2.5 py-1 text-[11px] font-medium text-[#193B54] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                      onClick={() => onSelectEmployee(rep)}
                      type="button"
                    >
                      <span>{rep.full_name}</span>
                      <span className="font-mono text-[10px] text-[#858a97]">
                        {rep.employee_code}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* Additional Notes (when present) */}
          {employee.notes ? (
            <section className="rounded-2xl border border-[#eceef4] bg-white p-4">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                <FileText size={12} />
                Additional Information
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#434959]">
                {employee.notes}
              </p>
            </section>
          ) : null}

          {/* Record Metadata */}
          <p className="text-[11px] text-[#8f95a5]">
            Record created {formatDateOnly(employee.created_at.slice(0, 10))} ·
            Last updated {formatRelativeTimestamp(employee.updated_at)}
          </p>
        </div>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-[#eceef4] bg-[#fbfcfe] px-6 py-4">
          <button
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#e2e5ee] bg-white px-4 text-xs font-semibold text-[#474d5e] transition hover:bg-slate-50"
            onClick={onClose}
            type="button"
          >
            Close
          </button>

          {canManage ? (
            <div className="flex items-center gap-2">
              <button
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/80 px-3.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                onClick={() => onDelete(employee)}
                type="button"
              >
                <Trash2 size={14} />
                Delete
              </button>
              <button
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-4 text-xs font-semibold text-white shadow-sm shadow-[#193B54]/25 transition hover:from-[#307c99] hover:to-[#1d4563]"
                onClick={() => onEdit(employee)}
                type="button"
              >
                <Pencil size={14} />
                Edit Employee
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
