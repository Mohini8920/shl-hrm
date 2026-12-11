
import {
  TASK_STATUSES,
  isOverdue,
  type Task,
  type TaskStatus,
} from "@/lib/hrm/task-types";

const priorityColors = {
  Low: "bg-slate-100 text-slate-600",
  Medium: "bg-blue-50 text-blue-700",
  High: "bg-orange-50 text-orange-700",
  Urgent: "bg-red-50 text-red-700",
};

type TaskCardProps = {
  task: Task;
  today: string;
  canManage?: boolean;
  busy?: boolean;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onStatusChange: (
    id: string,
    status: TaskStatus
  ) => void;
};

export default function TaskCard({
  task,
  today,
  canManage = true,
  busy = false,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">

      <div className="flex flex-wrap items-center justify-between gap-2">

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityColors[task.priority]}`}
        >
          {task.priority}
        </span>

        {isOverdue(task, today) && (
          <span className="text-xs font-semibold text-red-600">
            Overdue
          </span>
        )}

        {task.status === "Completed" && (
          <span className="text-xs font-semibold text-emerald-600">
            Completed
          </span>
        )}

      </div>

      <h3 className="mt-3 break-words font-semibold text-slate-900">
        {task.title}
      </h3>

      <p className="mt-2 break-words text-xs leading-5 text-slate-500">
        {task.description || "No description provided."}
      </p>

      <div className="mt-5 flex justify-between text-xs">

        <span className="text-slate-500">
          Progress
        </span>

        <span
          className={`font-semibold ${
            task.status === "Completed"
              ? "text-emerald-600"
              : "text-indigo-600"
          }`}
        >
          {task.progress}%
        </span>

      </div>

      <div
        role="progressbar"
        aria-label={`Progress of ${task.title}`}
        aria-valuenow={task.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-all ${
            task.status === "Completed"
              ? "bg-emerald-500"
              : "bg-[#514ed5]"
          }`}
          style={{ width: `${task.progress}%` }}
        />
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">

        <p>Assigned to: {task.assignedTo}</p>

        <p>Start: {task.startDate}</p>

        <p>Due: {task.dueDate}</p>

        {task.completedAt && (
          <p className="font-medium text-emerald-600">
            Completed:{" "}
            {new Intl.DateTimeFormat("en-IN", {
              timeZone: "Asia/Kolkata",
              dateStyle: "medium",
            }).format(new Date(task.completedAt))}
          </p>
        )}

      </div>

      {canManage ? (
        <>

          <select
            aria-label={`Status of ${task.title}`}
            value={task.status}
            disabled={busy}
            onChange={(event) =>
              onStatusChange(
                task.id,
                event.target.value as TaskStatus
              )
            }
            className="mt-4 w-full rounded-lg border border-slate-200 bg-white p-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {TASK_STATUSES.map((status) => (
              <option key={status}>
                {status}
              </option>
            ))}
          </select>

          <div className="mt-3 flex gap-2">

            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(task)}
              className="flex-1 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-100 disabled:opacity-50"
            >
              Edit
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(task.id)}
              className="flex-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
            >
              Delete
            </button>

          </div>

          {busy && (
            <p
              role="status"
              className="mt-3 text-center text-xs text-indigo-600"
            >
              Updating task...
            </p>
          )}

        </>
      ) : (
        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-semibold">
            Status: {task.status}
          </p>
          <p className="mt-1 text-slate-400">
            Read-only access
          </p>
        </div>
      )}

    </article>
  );
}
