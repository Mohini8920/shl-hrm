import { BarChart3 } from "lucide-react";

import type {
  EmployeePerformance,
} from "@/lib/hrm/performance-types";

interface PerformanceChartProps {
  performances: EmployeePerformance[];
}

function MetricBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number | null;
  color: string;
}) {
  const width = Math.min(
    100,
    Math.max(0, value ?? 0)
  );

  return (
    <div className="flex items-center gap-3">
      <div
        className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100"
        role={value === null ? undefined : "progressbar"}
        aria-label={label}
        aria-valuenow={value === null ? undefined : width}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>

      <span className="w-12 text-right text-xs font-semibold text-slate-700">
        {value === null ? "N/A" : `${value}%`}
      </span>
    </div>
  );
}

export default function PerformanceChart({
  performances,
}: PerformanceChartProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-[#514ed5]">
          <BarChart3 size={22} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Employee Performance Comparison
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Task completion and deadline adherence
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-5">
        <div className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-[#514ed5]" />
          <span className="text-xs text-slate-600">
            Completion rate
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-green-500" />
          <span className="text-xs text-slate-600">
            On-time delivery
          </span>
        </div>
      </div>

      {performances.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          No employee performance data available.
        </div>
      ) : (
        <div className="mt-6 max-h-[440px] space-y-6 overflow-y-auto">
          {performances.map(({ employee, metrics }) => (
            <div key={employee.id}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {employee.fullName}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {employee.department}
                  </p>
                </div>

                <span className="text-xs text-slate-500">
                  {metrics.completedTasks}/{metrics.totalTasks} tasks
                </span>
              </div>

              <div className="space-y-2">
                <MetricBar
                  label={`${employee.fullName} completion rate`}
                  value={metrics.completionRate}
                  color="bg-[#514ed5]"
                />

                <MetricBar
                  label={`${employee.fullName} on-time delivery`}
                  value={metrics.onTimeRate}
                  color="bg-green-500"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
        On-time delivery is calculated from completed tasks
        with recorded completion timestamps.
      </p>
    </section>
  );
}