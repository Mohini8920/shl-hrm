import {
  Star,
  ClipboardCheck,
} from "lucide-react";

import type {
  EmployeePerformance,
} from "@/lib/hrm/performance-types";

interface EmployeeScorecardProps {
  performance: EmployeePerformance;
  onReview: (employeeId: string) => void;
  canReview?: boolean;
}

interface ProgressMetricProps {
  label: string;
  value: number | null;
  color: string;
}

function ProgressMetric({
  label,
  value,
  color,
}: ProgressMetricProps) {
  const progress = Math.min(
    100,
    Math.max(0, value ?? 0)
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-600">
          {label}
        </span>

        <span className="text-xs font-semibold text-slate-900">
          {value === null ? "N/A" : `${value}%`}
        </span>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-slate-100"
        role={value === null ? undefined : "progressbar"}
        aria-label={value === null ? undefined : label}
        aria-valuenow={value === null ? undefined : progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default function EmployeeScorecard({
  performance,
  onReview,
  canReview = true,
}: EmployeeScorecardProps) {
  const {
    employee,
    metrics,
    latestReview,
  } = performance;

  const initials = employee.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-[#514ed5]">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-slate-900">
            {employee.fullName}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            {employee.designation} · {employee.department}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {employee.employeeCode}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
          <Star size={13} aria-hidden="true" />

          {latestReview
            ? `${latestReview.overallRating.toFixed(1)}/5`
            : "N/A"}
        </div>
      </div>

      <div className="my-5 border-t border-slate-100" />

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-slate-50 p-3 text-center">
          <p className="text-lg font-bold text-slate-900">
            {metrics.totalTasks}
          </p>

          <p className="mt-1 text-[11px] text-slate-500">
            Assigned
          </p>
        </div>

        <div className="rounded-xl bg-green-50 p-3 text-center">
          <p className="text-lg font-bold text-green-700">
            {metrics.completedTasks}
          </p>

          <p className="mt-1 text-[11px] text-green-600">
            Completed
          </p>
        </div>

        <div className="rounded-xl bg-red-50 p-3 text-center">
          <p className="text-lg font-bold text-red-700">
            {metrics.overdueTasks}
          </p>

          <p className="mt-1 text-[11px] text-red-600">
            Overdue
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <ProgressMetric
          label="Task completion"
          value={metrics.completionRate}
          color="bg-[#514ed5]"
        />

        <ProgressMetric
          label="On-time delivery"
          value={metrics.onTimeRate}
          color="bg-green-500"
        />

        <ProgressMetric
          label="Average progress"
          value={metrics.averageProgress}
          color="bg-blue-500"
        />
      </div>

      <div className="mt-6 rounded-xl bg-slate-50 p-3">
        <p className="text-xs font-medium text-slate-500">
          Latest finalized review
        </p>

        <p className="mt-1 text-xs font-semibold text-slate-700">
          {latestReview
            ? `${latestReview.periodStart} to ${latestReview.periodEnd}`
            : "No finalized review available"}
        </p>
      </div>

      <button
        type="button"
        disabled={!canReview}
        title={
          canReview
            ? undefined
            : "Only active employees can receive a new review."
        }
        onClick={() => onReview(employee.id)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-[#514ed5] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ClipboardCheck size={16} aria-hidden="true" />
        {canReview
          ? "Create Performance Review"
          : "New Review Unavailable"}
      </button>
    </article>
  );
}