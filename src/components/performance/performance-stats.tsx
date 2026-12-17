import {
  UsersRound,
  Target,
  Clock,
  Star,
  AlertCircle,
  ClipboardCheck,
} from "lucide-react";

import type {
  PerformanceSummary,
} from "@/lib/hrm/performance-types";

interface PerformanceStatsProps {
  summary: PerformanceSummary;
}

export default function PerformanceStats({
  summary,
}: PerformanceStatsProps) {
  const stats = [
    {
      title: "Total Employees",
      value: summary.totalEmployees,
      description: "Employees in scope",
      icon: UsersRound,
      iconColor: "text-indigo-600",
      iconBackground: "bg-indigo-50",
    },
    {
      title: "Task Completion",
      value:
        summary.completionRate === null
          ? "N/A"
          : `${summary.completionRate}%`,
      description: `${summary.completedTasks} of ${summary.totalTasks} tasks`,
      icon: Target,
      iconColor: "text-green-600",
      iconBackground: "bg-green-50",
    },
    {
      title: "On-time Delivery",
      value:
        summary.onTimeRate === null
          ? "N/A"
          : `${summary.onTimeRate}%`,
      description: "Recorded task completions",
      icon: Clock,
      iconColor: "text-blue-600",
      iconBackground: "bg-blue-50",
    },
    {
      title: "Average Rating",
      value:
        summary.averageRating === null
          ? "N/A"
          : `${summary.averageRating.toFixed(1)}/5`,
      description: "Finalized performance reviews",
      icon: Star,
      iconColor: "text-amber-600",
      iconBackground: "bg-amber-50",
    },
    {
      title: "Overdue Tasks",
      value: summary.overdueTasks,
      description: "Requires attention",
      icon: AlertCircle,
      iconColor: "text-red-600",
      iconBackground: "bg-red-50",
    },
    {
      title: "Total Reviews",
      value: summary.totalReviews,
      description: "Draft and finalized reviews",
      icon: ClipboardCheck,
      iconColor: "text-purple-600",
      iconBackground: "bg-purple-50",
    },
  ];

  return (
    <section
      aria-label="Performance statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <div
              className={`flex size-12 items-center justify-center rounded-xl ${stat.iconBackground}`}
            >
              <Icon
                size={23}
                className={stat.iconColor}
                aria-hidden="true"
              />
            </div>

            <p className="mt-4 text-sm font-medium text-slate-500">
              {stat.title}
            </p>

            <h3 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {stat.value}
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              {stat.description}
            </p>
          </div>
        );
      })}
    </section>
  );
}
