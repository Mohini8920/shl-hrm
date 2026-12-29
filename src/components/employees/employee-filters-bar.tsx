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
  type EmployeeDesignationOption,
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
  selectedDesignationId: string;
  onDesignationChange: (value: string) => void;
  selectedType: "all" | EmploymentType;
  onTypeChange: (value: "all" | EmploymentType) => void;
  selectedStatus: "all" | EmployeeStatus;
  onStatusChange: (value: "all" | EmployeeStatus) => void;
  sortBy: EmployeeSortOption;
  onSortChange: (value: EmployeeSortOption) => void;
  viewMode: DirectoryViewMode;
  onViewModeChange: (value: DirectoryViewMode) => void;
  departments: EmployeeDepartmentOption[];
  designations: EmployeeDesignationOption[];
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
  selectedDesignationId,
  onDesignationChange,
  selectedType,
  onTypeChange,
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  departments,
  designations,
  totalCount,
  filteredCount,
  hasActiveFilters,
  onClearFilters,
}: EmployeeFiltersBarProps) {
  return (
    <div className="space-y-3 border-b border-[#A6DDE0]/45 bg-[#EAF9F6]/45 px-4 py-4 sm:px-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Search */}
        <div className="relative flex-1 xl:max-w-sm">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4c6b7a]"
          />
          <input
            aria-label="Search employees by name, ID, email, or designation"
            className="h-10 w-full rounded-2xl border border-[#A6DDE0]/80 bg-white/95 pl-10 pr-9 text-sm text-[#111D2D] placeholder:text-[#6b8794] shadow-2xs outline-none transition focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, ID, email, or role…"
            type="search"
            value={searchQuery}
          />
          {searchQuery ? (
            <button
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#4c6b7a] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
              onClick={() => onSearchChange("")}
              type="button"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#286B85] sm:mr-0.5">
            <SlidersHorizontal size={13} />
            <span className="hidden sm:inline">Filters</span>
          </div>

          <select
            aria-label="Filter by department"
            className="h-10 rounded-2xl border border-[#A6DDE0]/80 bg-white/95 px-3 text-xs font-semibold text-[#193B54] shadow-2xs outline-none transition hover:border-[#4AA7B6] focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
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
            aria-label="Filter by designation"
            className="h-10 max-w-44 rounded-2xl border border-[#A6DDE0]/80 bg-white/95 px-3 text-xs font-semibold text-[#193B54] shadow-2xs outline-none transition hover:border-[#4AA7B6] focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
            onChange={(e) => onDesignationChange(e.target.value)}
            value={selectedDesignationId}
          >
            <option value="all">All Designations</option>
            <option value="unassigned">No Designation</option>
            {designations.map((desig) => (
              <option key={desig.id} value={desig.id}>
                {desig.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by employment type"
            className="h-10 rounded-2xl border border-[#A6DDE0]/80 bg-white/95 px-3 text-xs font-semibold text-[#193B54] shadow-2xs outline-none transition hover:border-[#4AA7B6] focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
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
            className="h-10 rounded-2xl border border-[#A6DDE0]/80 bg-white/95 px-3 text-xs font-semibold text-[#193B54] shadow-2xs outline-none transition hover:border-[#4AA7B6] focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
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
              className="pointer-events-none absolute left-3 text-[#286B85]"
            />
            <select
              aria-label="Sort employees"
              className="h-10 rounded-2xl border border-[#A6DDE0]/80 bg-white/95 pl-8 pr-3 text-xs font-semibold text-[#193B54] shadow-2xs outline-none transition hover:border-[#4AA7B6] focus:border-[#286B85] focus:ring-4 focus:ring-[#4AA7B6]/20"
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
            className="hidden items-center rounded-2xl border border-[#A6DDE0]/80 bg-white/95 p-1 shadow-2xs md:inline-flex"
            role="group"
          >
            <button
              aria-label="Table view"
              aria-pressed={viewMode === "table"}
              className={`rounded-xl p-1.5 transition ${
                viewMode === "table"
                  ? "bg-gradient-to-b from-[#286B85] to-[#193B54] text-white shadow-2xs"
                  : "text-[#4c6b7a] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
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
              className={`rounded-xl p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-gradient-to-b from-[#286B85] to-[#193B54] text-white shadow-2xs"
                  : "text-[#4c6b7a] hover:bg-[#EAF9F6] hover:text-[#111D2D]"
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#436070]">
        <p>
          Showing{" "}
          <span className="font-semibold text-[#111D2D]">{filteredCount}</span>{" "}
          of <span className="font-semibold text-[#111D2D]">{totalCount}</span>{" "}
          {totalCount === 1 ? "employee" : "employees"}
        </p>
        {hasActiveFilters ? (
          <button
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#A6DDE0]/80 bg-white px-2.5 py-1 text-xs font-semibold text-[#193B54] transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6]"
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
