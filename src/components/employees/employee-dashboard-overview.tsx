"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Clock,
  GraduationCap,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  EMPLOYEE_STATUS_META,
  type EmployeeRecord,
  type EmployeeStatus,
  type EmploymentType,
} from "@/lib/employees/types";
import {
  formatRelativeTimestamp,
  type EmployeeDashboardMetrics,
} from "@/lib/employees/utils";
import { EmployeeAvatar } from "./employee-avatar";

function AnimatedCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      const frame = window.requestAnimationFrame(() => setDisplay(value));
      return () => window.cancelAnimationFrame(frame);
    }

    const start = display;
    const diff = value - start;
    if (diff === 0) return;

    const duration = 380;
    let startTs: number | null = null;
    let rafId = 0;

    const step = (ts: number) => {
      if (startTs === null) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + diff * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span>{display.toLocaleString()}</span>;
}

interface EmployeeDashboardOverviewProps {
  metrics: EmployeeDashboardMetrics;
  activeStatusFilter: "all" | EmployeeStatus;
  activeTypeFilter: "all" | EmploymentType;
  activeDepartmentName: string | null;
  onQuickFilterStatus: (status: "all" | EmployeeStatus) => void;
  onQuickFilterType: (type: "all" | EmploymentType) => void;
  onQuickFilterDepartmentName: (departmentName: string) => void;
  onSelectEmployee: (employee: EmployeeRecord) => void;
  onJumpToDirectory: () => void;
}

export function EmployeeDashboardOverview({
  metrics,
  activeStatusFilter,
  activeTypeFilter,
  activeDepartmentName,
  onQuickFilterStatus,
  onQuickFilterType,
  onQuickFilterDepartmentName,
  onSelectEmployee,
  onJumpToDirectory,
}: EmployeeDashboardOverviewProps) {
  const activePct =
    metrics.total > 0 ? Math.round((metrics.active / metrics.total) * 100) : 0;

  const statCards = [
    {
      id: "total",
      label: "Total Employees",
      value: metrics.total,
      subtitle: "Organization headcount",
      icon: Users,
      iconTone: "bg-[#193B54]/12 text-[#111D2D] ring-1 ring-[#193B54]/20",
      accentBar: "from-[#111D2D] via-[#193B54] to-[#286B85]",
      isActive: activeStatusFilter === "all" && activeTypeFilter === "all",
      onClick: () => {
        onQuickFilterStatus("all");
        onQuickFilterType("all");
        onJumpToDirectory();
      },
    },
    {
      id: "active",
      label: "Active Employees",
      value: metrics.active,
      subtitle: `${activePct}% of workforce`,
      icon: UserCheck,
      iconTone: "bg-teal-50 text-teal-800 ring-1 ring-teal-300/70",
      accentBar: "from-teal-600 to-[#4AA7B6]",
      isActive: activeStatusFilter === "active",
      onClick: () => {
        onQuickFilterStatus(activeStatusFilter === "active" ? "all" : "active");
        onJumpToDirectory();
      },
    },
    {
      id: "interns",
      label: "Interns",
      value: metrics.interns,
      subtitle: "Internship track",
      icon: GraduationCap,
      iconTone: "bg-[#A6DDE0]/40 text-[#193B54] ring-1 ring-[#4AA7B6]/45",
      accentBar: "from-[#286B85] to-[#4AA7B6]",
      isActive: activeTypeFilter === "intern",
      onClick: () => {
        onQuickFilterType(activeTypeFilter === "intern" ? "all" : "intern");
        onJumpToDirectory();
      },
    },
    {
      id: "on_leave",
      label: "On Leave",
      value: metrics.onLeave,
      subtitle: "Currently away",
      icon: Clock,
      iconTone: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
      accentBar: "from-amber-500 to-orange-400",
      isActive: activeStatusFilter === "on_leave",
      onClick: () => {
        onQuickFilterStatus(
          activeStatusFilter === "on_leave" ? "all" : "on_leave",
        );
        onJumpToDirectory();
      },
    },
    {
      id: "recent",
      label: "Recently Added",
      value: metrics.recentlyAdded,
      subtitle: "Joined last 30 days",
      icon: UserPlus,
      iconTone: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80",
      accentBar: "from-sky-500 to-blue-400",
      isActive: false,
      onClick: onJumpToDirectory,
    },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <section
        aria-label="Employee metrics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br from-white/92 via-white/82 to-[#EAF9F6]/75 p-4 text-left backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_38px_-16px_rgba(17,29,45,0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#286B85] sm:p-5 ${
                card.isActive
                  ? "border-[#286B85]/50 ring-2 ring-[#4AA7B6]/25 shadow-[0_12px_28px_-12px_rgba(25,59,84,0.26)]"
                  : "border-[#A6DDE0]/60 shadow-[0_8px_24px_-16px_rgba(17,29,45,0.16)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${card.accentBar} opacity-75 transition-opacity group-hover:opacity-100`}
              />
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex size-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${card.iconTone}`}
                >
                  <Icon size={17} />
                </span>
                <ArrowUpRight
                  size={14}
                  className="text-[#8cb2be] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#286B85]"
                />
              </div>
              <p className="mt-4 text-2xl font-semibold tracking-tight text-[#111D2D] sm:text-[28px]">
                <AnimatedCounter value={card.value} />
              </p>
              <p className="mt-1 text-xs font-semibold text-[#193B54]">
                {card.label}
              </p>
              <p className="mt-0.5 text-[11px] text-[#4c6b7a]">
                {card.subtitle}
              </p>
            </button>
          );
        })}
      </section>

      {/* Analytics + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Workforce Composition & Department Chart */}
        <section className="rounded-3xl border border-[#A6DDE0]/60 bg-white/80 p-5 shadow-[0_16px_40px_-22px_rgba(17,29,45,0.2),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl border border-[#286B85]/20 bg-gradient-to-br from-[#286B85]/16 to-[#4AA7B6]/18 text-[#193B54]">
                <BarChart3 size={15} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#111D2D]">
                  Workforce Distribution
                </h2>
                <p className="text-[11px] text-[#4c6b7a]">
                  Click a department or type to filter records
                </p>
              </div>
            </div>
            <span className="rounded-full border border-[#A6DDE0]/70 bg-[#EAF9F6]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#193B54]">
              Live database metrics
            </span>
          </div>

          {metrics.total === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#e4e6ec] bg-[#fafbfd] px-4 py-8 text-center text-xs text-[#838998]">
              Analytics will appear automatically once employees are added.
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {/* Department Bars */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#838998]">
                  By Department
                </p>
                <div className="space-y-2">
                  {metrics.departmentBreakdown.map((dept) => {
                    const isSelected = activeDepartmentName === dept.name;
                    return (
                      <button
                        key={dept.name}
                        type="button"
                        onClick={() => onQuickFilterDepartmentName(dept.name)}
                        className={`group block w-full rounded-xl p-1.5 text-left transition hover:bg-[#EAF9F6]/80 ${
                          isSelected ? "bg-[#EAF9F6] ring-1 ring-[#4AA7B6]/50" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-[#193B54] group-hover:text-[#286B85]">
                            {dept.name}
                          </span>
                          <span className="shrink-0 tabular-nums text-[11px] text-[#4c6b7a]">
                            {dept.count} ({dept.percent}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EAF9F6]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#193B54] via-[#286B85] to-[#4AA7B6] transition-all duration-500"
                            style={{ width: `${Math.max(dept.percent, 4)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Employment Type Breakdown */}
              <div className="flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#838998]">
                    Employment Type Mix
                  </p>
                  {/* Segmented Bar */}
                  <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#eef0f6]">
                    {metrics.employmentTypeBreakdown.map((item) =>
                      item.count > 0 ? (
                        <div
                          key={item.type}
                          className="h-full transition-all duration-500"
                          style={{
                            width: `${item.percent}%`,
                            backgroundColor: item.barColor,
                          }}
                          title={`${item.label}: ${item.count} (${item.percent}%)`}
                        />
                      ) : null,
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {metrics.employmentTypeBreakdown.map((item) => {
                    const selected = activeTypeFilter === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() =>
                          onQuickFilterType(selected ? "all" : item.type)
                        }
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition hover:border-[#4AA7B6] hover:bg-[#EAF9F6]/70 ${
                          selected
                            ? "border-[#286B85]/50 bg-[#EAF9F6]"
                            : "border-[#A6DDE0]/55 bg-white/80"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: item.barColor }}
                          />
                          <span className="truncate text-xs font-medium text-[#3b4050]">
                            {item.label}
                          </span>
                        </span>
                        <span className="ml-2 shrink-0 text-xs font-semibold tabular-nums text-[#1e222e]">
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Recent Employee Activity */}
        <section className="rounded-3xl border border-[#A6DDE0]/60 bg-white/80 p-5 shadow-[0_16px_40px_-22px_rgba(17,29,45,0.2),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl border border-teal-300/70 bg-teal-50 text-teal-800">
                <Sparkles size={15} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#111D2D]">
                  Recent Employee Activity
                </h2>
                <p className="text-[11px] text-[#4c6b7a]">
                  Latest additions and profile updates
                </p>
              </div>
            </div>
            {metrics.total > 0 && (
              <button
                type="button"
                onClick={onJumpToDirectory}
                className="text-xs font-semibold text-[#286B85] hover:text-[#111D2D] hover:underline"
              >
                View all
              </button>
            )}
          </div>

          {metrics.recentEmployees.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#e4e6ec] bg-[#fafbfd] px-4 py-8 text-center text-xs text-[#838998]">
              No recent employee activity yet.
            </div>
          ) : (
            <ul className="mt-3.5 divide-y divide-[#f1f3f8]">
              {metrics.recentEmployees.map((emp) => {
                const statusMeta = EMPLOYEE_STATUS_META[emp.status];
                return (
                  <li key={emp.id}>
                    <button
                      type="button"
                      onClick={() => onSelectEmployee(emp)}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-[#EAF9F6]/70"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <EmployeeAvatar
                          avatarUrl={emp.avatar_url}
                          firstName={emp.first_name}
                          lastName={emp.last_name}
                          seed={emp.employee_code || emp.id}
                          showStatusDot
                          size="sm"
                          status={emp.status}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#111D2D] group-hover:text-[#286B85]">
                            {emp.full_name}
                          </p>
                          <p className="truncate text-[11px] text-[#7c8291]">
                            <span className="font-mono">{emp.employee_code}</span>
                            {emp.department_name
                              ? ` · ${emp.department_name}`
                              : emp.designation_title
                                ? ` · ${emp.designation_title}`
                                : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
                          />
                          {statusMeta.label}
                        </span>
                        <span className="text-[10px] text-[#8d93a2]">
                          {formatRelativeTimestamp(emp.updated_at)}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
