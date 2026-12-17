
import {
  ClipboardCheck,
  LayoutDashboard,
  CalendarDays,
  UserRoundCheck,
} from "lucide-react";

import { isOverdue, type Task } from "@/lib/hrm/task-types";

export default function TaskStats({
  tasks,
  today,
}: {
  tasks: Task[];
  today: string;
}) {
  const stats = [
    {
      label: "Total Tasks",
      value: tasks.length,
      icon: LayoutDashboard,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "In Progress",
      value: tasks.filter(
        (task) => task.status === "In Progress"
      ).length,
      icon: ClipboardCheck,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Completed",
      value: tasks.filter(
        (task) => task.status === "Completed"
      ).length,
      icon: UserRoundCheck,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Overdue",
      value: tasks.filter(
        (task) => isOverdue(task, today)
      ).length,
      icon: CalendarDays,
      color: "bg-red-50 text-red-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, color }) => (
        <div
          key={label}
          className="rounded-2xl border border-[#e7e8ee] bg-white p-5 shadow-sm"
        >
          <div className={`mb-4 inline-flex rounded-xl p-3 ${color}`}>
            <Icon size={22} />
          </div>

          <p className="text-3xl font-bold text-slate-900">
            {value}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
