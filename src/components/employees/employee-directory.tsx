"use client";

import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserRoundSearch,
} from "lucide-react";
import {
  EMPLOYEE_STATUS_META,
  EMPLOYMENT_TYPE_META,
  type EmployeeRecord,
} from "@/lib/employees/types";
import { formatDateOnly } from "@/lib/employees/utils";
import { EmployeeAvatar } from "./employee-avatar";
import type { DirectoryViewMode } from "./employee-filters-bar";

interface EmployeeDirectoryProps {
  employees: EmployeeRecord[];
  totalUnfilteredCount: number;
  viewMode: DirectoryViewMode;
  canManage: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onViewEmployee: (employee: EmployeeRecord) => void;
  onEditEmployee: (employee: EmployeeRecord) => void;
  onDeleteEmployee: (employee: EmployeeRecord) => void;
  onAddEmployee: () => void;
  onClearFilters: () => void;
}

export function EmployeeDirectory({
  employees,
  totalUnfilteredCount,
  viewMode,
  canManage,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onAddEmployee,
  onClearFilters,
}: EmployeeDirectoryProps) {
  const totalPages = Math.max(1, Math.ceil(employees.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageItems = employees.slice(startIdx, startIdx + pageSize);

  if (employees.length === 0) {
    const isTrulyEmpty = totalUnfilteredCount === 0;
    const isRestrictedView = isTrulyEmpty && !canManage;
    return (
      <div className="px-6 py-16 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#EAF9F6] text-[#286B85] ring-1 ring-[#A6DDE0]">
          <UserRoundSearch size={24} />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[#1e222e]">
          {isRestrictedView
            ? "Employee directory requires HR or Admin access"
            : isTrulyEmpty
              ? "No employees added yet"
              : "No matching employees found"}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#767c8c]">
          {isRestrictedView
            ? "Organization-wide employee records are protected by role-based access policies. Sign in with an HR or Admin account to view and manage employee profiles."
            : isTrulyEmpty
              ? "Build your organization directory by adding your first full-time employee or intern."
              : "Try adjusting your search query or clearing one of the active filters."}
        </p>
        <div className="mt-5 flex justify-center gap-2.5">
          {isTrulyEmpty && canManage ? (
            <button
              className="inline-flex h-10 items-center gap-2 rounded-2xl bg-gradient-to-b from-[#286B85] to-[#193B54] px-4 text-xs font-semibold text-white shadow-sm shadow-[#193B54]/25 transition hover:from-[#307c99] hover:to-[#1d4563]"
              onClick={onAddEmployee}
              type="button"
            >
              <Plus size={15} />
              Add First Employee
            </button>
          ) : !isTrulyEmpty ? (
            <button
              className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#A6DDE0]/80 bg-white px-4 text-xs font-semibold text-[#193B54] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
              onClick={onClearFilters}
              type="button"
            >
              Clear all filters
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Desktop Table View (shown on md+ when viewMode === 'table') */}
      {viewMode === "table" ? (
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-[#A6DDE0]/45 bg-[#EAF9F6]/55">
                <th className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Employee
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Employee ID
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Department & Role
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Type
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Status
                </th>
                <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Joining Date
                </th>
                <th className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#7f8594]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f8]">
              {pageItems.map((emp) => {
                const statusMeta = EMPLOYEE_STATUS_META[emp.status];
                const typeMeta = EMPLOYMENT_TYPE_META[emp.employment_type];
                return (
                  <tr
                    key={emp.id}
                    className="group cursor-pointer transition-colors hover:bg-[#EAF9F6]/55"
                    onClick={() => onViewEmployee(emp)}
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar
                          avatarUrl={emp.avatar_url}
                          firstName={emp.first_name}
                          lastName={emp.last_name}
                          seed={emp.employee_code || emp.id}
                          showStatusDot
                          size="md"
                          status={emp.status}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#111D2D] group-hover:text-[#286B85]">
                            {emp.full_name}
                          </p>
                          <p className="truncate text-xs text-[#7c8291]">
                            {emp.email || emp.phone || "No contact added"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center whitespace-nowrap rounded-lg border border-[#A6DDE0]/70 bg-[#EAF9F6]/75 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#193B54]">
                        {emp.employee_code}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-[#2c313f]">
                        {emp.department_name || "Unassigned"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7f8594]">
                        {emp.designation_title || "No designation"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
                        />
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#555b68]">
                      {formatDateOnly(emp.hire_date)}
                    </td>
                    <td
                      className="px-6 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          aria-label={`View ${emp.full_name}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#355666] transition hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                          onClick={() => onViewEmployee(emp)}
                          title="View Details"
                          type="button"
                        >
                          <Eye size={14} />
                          <span className="hidden xl:inline">View</span>
                        </button>
                        {canManage ? (
                          <>
                            <button
                              aria-label={`Edit ${emp.full_name}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#355666] transition hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                              onClick={() => onEditEmployee(emp)}
                              title="Edit Employee"
                              type="button"
                            >
                              <Pencil size={14} />
                              <span className="hidden xl:inline">Edit</span>
                            </button>
                            <button
                              aria-label={`Delete ${emp.full_name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6a8694] transition hover:bg-red-50 hover:text-red-600"
                              onClick={() => onDeleteEmployee(emp)}
                              title="Delete Employee"
                              type="button"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* Card Grid View (always rendered on mobile <md, and on md+ when viewMode === 'grid') */}
      <div
        className={`grid gap-3.5 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3 ${
          viewMode === "table" ? "md:hidden" : ""
        }`}
      >
        {pageItems.map((emp) => {
          const statusMeta = EMPLOYEE_STATUS_META[emp.status];
          const typeMeta = EMPLOYMENT_TYPE_META[emp.employment_type];
          return (
            <article
              key={emp.id}
              className="group flex flex-col justify-between rounded-2xl border border-[#A6DDE0]/60 bg-white/90 p-4 shadow-2xs backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4AA7B6] hover:shadow-[0_14px_30px_-14px_rgba(17,29,45,0.2)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <button
                    className="flex min-w-0 items-center gap-3 text-left"
                    onClick={() => onViewEmployee(emp)}
                    type="button"
                  >
                    <EmployeeAvatar
                      avatarUrl={emp.avatar_url}
                      firstName={emp.first_name}
                      lastName={emp.last_name}
                      seed={emp.employee_code || emp.id}
                      showStatusDot
                      size="lg"
                      status={emp.status}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#111D2D] group-hover:text-[#286B85]">
                        {emp.full_name}
                      </h3>
                      <p className="truncate text-xs text-[#737989]">
                        {emp.designation_title || "No designation"}
                      </p>
                      <span className="mt-1 inline-block rounded-md border border-[#e8eaf2] bg-[#f7f8fc] px-2 py-0.5 font-mono text-[11px] font-medium text-[#4a5060]">
                        {emp.employee_code}
                      </span>
                    </div>
                  </button>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
                    />
                    {statusMeta.label}
                  </span>
                </div>

                <dl className="mt-4 space-y-2 border-t border-[#f1f3f8] pt-3 text-xs text-[#5d6373]">
                  <div className="flex items-center gap-2">
                    <Building2 size={13} className="shrink-0 text-[#9197a6]" />
                    <span className="truncate">
                      {emp.department_name || "Unassigned Department"}
                    </span>
                    <span
                      className={`ml-auto shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${typeMeta.badgeClass}`}
                    >
                      {typeMeta.shortLabel}
                    </span>
                  </div>
                  {emp.email ? (
                    <div className="flex items-center gap-2">
                      <Mail size={13} className="shrink-0 text-[#9197a6]" />
                      <span className="truncate">{emp.email}</span>
                    </div>
                  ) : null}
                  {emp.phone ? (
                    <div className="flex items-center gap-2">
                      <Phone size={13} className="shrink-0 text-[#9197a6]" />
                      <span className="truncate">{emp.phone}</span>
                    </div>
                  ) : null}
                  <div className="flex items-center gap-2">
                    <Calendar size={13} className="shrink-0 text-[#9197a6]" />
                    <span>Joined {formatDateOnly(emp.hire_date)}</span>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-[#f1f3f8] pt-3">
                <button
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#A6DDE0]/75 bg-[#EAF9F6]/65 text-xs font-semibold text-[#193B54] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                  onClick={() => onViewEmployee(emp)}
                  type="button"
                >
                  <Eye size={13} />
                  Details
                </button>
                {canManage ? (
                  <>
                    <button
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#A6DDE0]/75 bg-white text-xs font-semibold text-[#193B54] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
                      onClick={() => onEditEmployee(emp)}
                      type="button"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      aria-label={`Delete ${emp.full_name}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A6DDE0]/70 bg-white text-[#6a8694] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      onClick={() => onDeleteEmployee(emp)}
                      type="button"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination Footer */}
      {employees.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef4] bg-[#fbfcfe] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-[#6f7585]">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              className="h-8 rounded-lg border border-[#A6DDE0]/80 bg-white px-2 text-xs font-semibold text-[#193B54] outline-none focus:border-[#286B85]"
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              value={pageSize}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#5d6373]">
            <span>
              Page <strong className="text-[#1e222e]">{safePage}</strong> of{" "}
              <strong className="text-[#1e222e]">{totalPages}</strong>
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A6DDE0]/80 bg-white text-[#286B85] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D] disabled:cursor-not-allowed disabled:opacity-45"
                disabled={safePage <= 1}
                onClick={() => onPageChange(safePage - 1)}
                type="button"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A6DDE0]/80 bg-white text-[#286B85] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6] hover:text-[#111D2D] disabled:cursor-not-allowed disabled:opacity-45"
                disabled={safePage >= totalPages}
                onClick={() => onPageChange(safePage + 1)}
                type="button"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
