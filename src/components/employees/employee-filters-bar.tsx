"use client";

import {
  ArrowUpDown,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  EMPLOYEE_STATUS_META,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_TYPES,
  type EmployeeDepartmentOption,
  type EmployeeStatus,
  type EmploymentType,
} from "@/lib/employees/types";

export type EmployeeSortOption =
  | "newest"
  | "name_asc"
  | "name_desc"
  | "hire_newest"
  | "hire_oldest"
  | "code_asc";

export type DirectoryViewMode = "table" | "grid";

interface EmployeeFiltersBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedDepartmentId: string;
  onDepartmentChange: (value: string) => void;
  selectedType: "all" | EmploymentType;
  onTypeChange: (value: "all" | EmploymentType) => void;
  selectedStatus: "all" | EmployeeStatus;
  onStatusChange: (value: "all" | EmployeeStatus) => void;
  sortBy: EmployeeSortOption;
  onSortChange: (value: EmployeeSortOption) => void;
  viewMode: DirectoryViewMode;
  onViewModeChange: (value: DirectoryViewMode) => void;
  departments: EmployeeDepartmentOption[];
  totalCount: number;
  filteredCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function EmployeeFiltersBar({
  searchQuery,
  onSearchChange,
  selectedDepartmentId,
  onDepartmentChange,
  selectedType,
  onTypeChange,
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  departments,
  totalCount,
  filteredCount,
  hasActiveFilters,
  onClearFilters,
}: EmployeeFiltersBarProps) {
  return (
    <div className="space-y-3 border-b border-[#eceef4] bg-[#fbfcfe] px-4 py-4 sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search */}
        <div className="relative flex-1 lg:max-w-md">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a97]"
          />
          <input
            aria-label="Search employees by name, ID, email, or designation"
            className="h-10 w-full rounded-xl border border-[#e2e5ee] bg-white pl-10 pr-9 text-sm text-[#232735] placeholder:text-[#949aa8] shadow-2xs outline-none transition focus:border-[#514ed5] focus:ring-3 focus:ring-[#514ed5]/10"
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, ID, email, or role…"
            type="search"
            value={searchQuery}
          />
          {searchQuery ? (
            <button
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#858a97] hover:bg-slate-100 hover:text-[#232735]"
              onClick={() => onSearchChange("")}
              type="button"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7b8190] sm:mr-1">
            <SlidersHorizontal size={13} />
            <span className="hidden sm:inline">Filters</span>
          </div>

          <select
            aria-label="Filter by department"
            className="h-10 rounded-xl border border-[#e2e5ee] bg-white px-3 text-xs font-medium text-[#343947] shadow-2xs outline-none transition hover:border-[#cfd4e2] focus:border-[#514ed5] focus:ring-3 focus:ring-[#514ed5]/10"
            onChange={(e) => onDepartmentChange(e.target.value)}
            value={selectedDepartmentId}
          >
            <option value="all">All Departments</option>
            <option value="unassigned">Unassigned</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by employment type"
            className="h-10 rounded-xl border border-[#e2e5ee] bg-white px-3 text-xs font-medium text-[#343947] shadow-2xs outline-none transition hover:border-[#cfd4e2] focus:border-[#514ed5] focus:ring-3 focus:ring-[#514ed5]/10"
            onChange={(e) =>
              onTypeChange(e.target.value as "all" | EmploymentType)
            }
            value={selectedType}
          >
            <option value="all">All Types</option>
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {EMPLOYMENT_TYPE_META[type].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            className="h-10 rounded-xl border border-[#e2e5ee] bg-white px-3 text-xs font-medium text-[#343947] shadow-2xs outline-none transition hover:border-[#cfd4e2] focus:border-[#514ed5] focus:ring-3 focus:ring-[#514ed5]/10"
            onChange={(e) =>
              onStatusChange(e.target.value as "all" | EmployeeStatus)
            }
            value={selectedStatus}
          >
            <option value="all">All Statuses</option>
            {EMPLOYEE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {EMPLOYEE_STATUS_META[status].label}
              </option>
            ))}
          </select>

          <div className="relative inline-flex items-center">
            <ArrowUpDown
              size={13}
              className="pointer-events-none absolute left-3 text-[#858a97]"
            />
            <select
              aria-label="Sort employees"
              className="h-10 rounded-xl border border-[#e2e5ee] bg-white pl-8 pr-3 text-xs font-medium text-[#343947] shadow-2xs outline-none transition hover:border-[#cfd4e2] focus:border-[#514ed5] focus:ring-3 focus:ring-[#514ed5]/10"
              onChange={(e) => onSortChange(e.target.value as EmployeeSortOption)}
              value={sortBy}
            >
              <option value="newest">Recently Added</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="hire_newest">Joining Date (Newest)</option>
              <option value="hire_oldest">Joining Date (Oldest)</option>
              <option value="code_asc">Employee ID</option>
            </select>
          </div>

          {/* Desktop View Switcher */}
          <div
            aria-label="Directory layout"
            className="hidden items-center rounded-xl border border-[#e2e5ee] bg-white p-1 shadow-2xs md:inline-flex"
            role="group"
          >
            <button
              aria-label="Table view"
              aria-pressed={viewMode === "table"}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "table"
                  ? "bg-[#514ed5] text-white shadow-2xs"
                  : "text-[#747a87] hover:bg-slate-100 hover:text-[#232735]"
              }`}
              onClick={() => onViewModeChange("table")}
              title="Table view"
              type="button"
            >
              <List size={15} />
            </button>
            <button
              aria-label="Card grid view"
              aria-pressed={viewMode === "grid"}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-[#514ed5] text-white shadow-2xs"
                  : "text-[#747a87] hover:bg-slate-100 hover:text-[#232735]"
              }`}
              onClick={() => onViewModeChange("grid")}
              title="Card view"
              type="button"
            >
              <LayoutGrid size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Results Summary & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737989]">
        <p>
          Showing{" "}
          <span className="font-semibold text-[#1e222e]">{filteredCount}</span>{" "}
          of <span className="font-semibold text-[#1e222e]">{totalCount}</span>{" "}
          {totalCount === 1 ? "employee" : "employees"}
        </p>
        {hasActiveFilters ? (
          <button
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e5ee] bg-white px-2.5 py-1 text-xs font-medium text-[#514ed5] transition hover:border-[#514ed5]/30 hover:bg-[#f4f3ff]"
            onClick={onClearFilters}
            type="button"
          >
            <RotateCcw size={12} />
            Reset filters
          </button>
        ) : null}
      </div>
    </div>
  );
}
