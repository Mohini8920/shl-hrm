"use client";

import {
  Calendar,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { getMonthName } from "@/lib/holidays/date-utils";
import {
  APPLICABILITY_SCOPES,
  HOLIDAY_CATEGORIES,
  HOLIDAY_CATEGORY_META,
  HOLIDAY_POLICY_META,
  HOLIDAY_POLICY_TYPES,
  INDIA_STATES,
  INDIA_UNION_TERRITORIES,
  type HolidayCategory,
  type HolidayPolicyType,
} from "@/lib/holidays/types";

export type CategoryFilterValue = "all" | HolidayCategory;
export type PolicyFilterValue = "all" | HolidayPolicyType;
export type MonthFilterValue = "all" | number;

interface HolidayFiltersProps {
  searchQuery: string;
  selectedCategory: CategoryFilterValue;
  selectedMonthFilter: MonthFilterValue;
  selectedRegion: string;
  selectedPolicy: PolicyFilterValue;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: CategoryFilterValue) => void;
  onMonthFilterChange: (value: MonthFilterValue) => void;
  onRegionChange: (value: string) => void;
  onPolicyChange: (value: PolicyFilterValue) => void;
  onClearFilters: () => void;
}

export function HolidayFilters({
  searchQuery,
  selectedCategory,
  selectedMonthFilter,
  selectedRegion,
  selectedPolicy,
  hasActiveFilters,
  onSearchChange,
  onCategoryChange,
  onMonthFilterChange,
  onRegionChange,
  onPolicyChange,
  onClearFilters,
}: HolidayFiltersProps) {
  return (
    <section
      aria-label="Search and filter holidays"
      className="shl-no-print space-y-3 rounded-3xl border border-white/90 bg-white/75 p-4 shadow-[0_14px_38px_-18px_rgba(24,29,48,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] ring-1 ring-slate-900/[0.045] backdrop-blur-xl"
    >
      {/* Top Row: Search + Month + Region/State + Policy Type */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7b8294]"
            size={15}
          />
          <input
            aria-label="Search holidays by name"
            className="h-10 w-full rounded-2xl border border-slate-900/[0.08] bg-white/90 pl-10 pr-9 text-sm text-[#151925] placeholder:text-[#8b92a3] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-150 focus:border-[#514ed5]/50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#514ed5]/10"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search holidays by name (e.g., Diwali, Holi, Onam, Pongal, Christmas)…"
            type="search"
            value={searchQuery}
          />
          {searchQuery && (
            <button
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[#7b8294] transition hover:bg-slate-900/[0.06] hover:text-[#181b25]"
              onClick={() => onSearchChange("")}
              type="button"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {/* Month filter */}
          <label className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-900/[0.08] bg-white/90 px-3 text-xs font-medium text-[#5d6475] transition focus-within:border-[#514ed5]/50 focus-within:ring-4 focus-within:ring-[#514ed5]/10">
            <Calendar aria-hidden="true" className="text-[#7b8294]" size={13} />
            <span className="sr-only">Filter by month</span>
            <select
              aria-label="Filter holidays by month"
              className="w-full cursor-pointer bg-transparent pr-1 text-xs font-semibold text-[#151925] outline-none sm:w-auto"
              onChange={(event) => {
                const value = event.target.value;
                onMonthFilterChange(value === "all" ? "all" : Number(value));
              }}
              value={
                selectedMonthFilter === "all"
                  ? "all"
                  : String(selectedMonthFilter)
              }
            >
              <option value="all">All months</option>
              {Array.from({ length: 12 }, (_, idx) => (
                <option key={idx + 1} value={String(idx + 1)}>
                  {getMonthName(idx + 1)}
                </option>
              ))}
            </select>
          </label>

          {/* Extensible India-Wide Region / Applicability Filter */}
          <label className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-900/[0.08] bg-white/90 px-3 text-xs font-medium text-[#5d6475] transition focus-within:border-[#514ed5]/50 focus-within:ring-4 focus-within:ring-[#514ed5]/10">
            <MapPin aria-hidden="true" className="text-[#7b8294]" size={13} />
            <span className="sr-only">Filter by state or applicability</span>
            <select
              aria-label="Filter holidays by state, UT, or applicability"
              className="w-full cursor-pointer bg-transparent pr-1 text-xs font-semibold text-[#151925] outline-none sm:max-w-44"
              onChange={(event) => onRegionChange(event.target.value)}
              value={selectedRegion}
            >
              <option value="all">All Regions &amp; States</option>
              <optgroup label="Pan-India &amp; Organization">
                {APPLICABILITY_SCOPES.map((scope) => (
                  <option key={scope} value={scope}>
                    {scope}
                  </option>
                ))}
              </optgroup>
              <optgroup label="States">
                {INDIA_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Union Territories">
                {INDIA_UNION_TERRITORIES.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          {/* Policy Type Filter */}
          <label className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-900/[0.08] bg-white/90 px-3 text-xs font-medium text-[#5d6475] transition focus-within:border-[#514ed5]/50 focus-within:ring-4 focus-within:ring-[#514ed5]/10">
            <ShieldCheck
              aria-hidden="true"
              className="text-[#7b8294]"
              size={13}
            />
            <span className="sr-only">Filter by holiday type</span>
            <select
              aria-label="Filter holidays by policy type"
              className="w-full cursor-pointer bg-transparent pr-1 text-xs font-semibold text-[#151925] outline-none sm:w-auto"
              onChange={(event) =>
                onPolicyChange(event.target.value as PolicyFilterValue)
              }
              value={selectedPolicy}
            >
              <option value="all">All holiday types</option>
              {HOLIDAY_POLICY_TYPES.map((policy) => (
                <option key={policy} value={policy}>
                  {HOLIDAY_POLICY_META[policy].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Bottom Row: Category Pills + Clear Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-900/[0.06] bg-slate-900/[0.03] p-1"
          role="group"
        >
          <button
            aria-pressed={selectedCategory === "all"}
            className={`h-8 rounded-xl px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 ${
              selectedCategory === "all"
                ? "bg-white text-[#151925] shadow-[0_2px_6px_rgba(15,23,42,0.08)]"
                : "text-[#5d6475] hover:text-[#181b25]"
            }`}
            onClick={() => onCategoryChange("all")}
            type="button"
          >
            All
          </button>

          {HOLIDAY_CATEGORIES.map((category) => {
            const meta = HOLIDAY_CATEGORY_META[category];
            const isSelected = selectedCategory === category;
            return (
              <button
                aria-pressed={isSelected}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40 ${
                  isSelected
                    ? "bg-white text-[#151925] shadow-[0_2px_6px_rgba(15,23,42,0.08)]"
                    : "text-[#5d6475] hover:text-[#181b25]"
                }`}
                key={category}
                onClick={() => onCategoryChange(category)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${meta.dotClass}`}
                />
                {meta.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-900/[0.09] bg-white/90 px-3 text-xs font-semibold text-[#4c5364] transition hover:bg-white hover:text-[#151925] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#514ed5]/40"
            onClick={onClearFilters}
            type="button"
          >
            <RotateCcw size={13} />
            <span>Clear filters</span>
          </button>
        )}
      </div>
    </section>
  );
}
