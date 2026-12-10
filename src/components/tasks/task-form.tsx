
"use client";

import { useState, type FormEvent } from "react";

import {
  DEMO_EMPLOYEES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskInput,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/hrm/task-types";

export default function TaskForm({
  task,
  today,
  onSave,
  onClose,
}: {
  task?: Task;
  today: string;
  onSave: (data: TaskInput) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<TaskInput>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    assignedTo: task?.assignedTo ?? "",
    priority: task?.priority ?? "Medium",
    status: task?.status ?? "To Do",
    progress: task?.progress ?? 0,
    startDate: task?.startDate ?? today,
    dueDate: task?.dueDate ?? "",
  });

  const [error, setError] = useState("");

  function update<K extends keyof TaskInput>(
    key: K,
    value: TaskInput[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim() || !form.assignedTo) {
      setError("Please enter a title and select an employee.");
      return;
    }

    if (form.dueDate < form.startDate) {
      setError("Due date cannot be before the start date.");
      return;
    }

    onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      progress:
        form.status === "Completed"
          ? 100
          : Math.min(form.progress, 99),
    });
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="task-form-title" className="text-xl font-bold">
            {task ? "Edit Task" : "Create New Task"}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-sm text-slate-500"
          >
            Close
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium">
            Task title
            <input
              autoFocus
              required
              maxLength={150}
              className={inputClass}
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="Enter task title"
            />
          </label>

          <label className="block text-sm font-medium">
            Description
            <textarea
              className={inputClass}
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(e) =>
                update("description", e.target.value)
              }
              placeholder="Describe the task..."
            />
          </label>

          <label className="block text-sm font-medium">
            Assign employee
            <select
              required
              className={inputClass}
              value={form.assignedTo}
              onChange={(e) =>
                update("assignedTo", e.target.value)
              }
            >
              <option value="">Select employee</option>
              {DEMO_EMPLOYEES.map((employee) => (
                <option key={employee}>{employee}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="text-sm font-medium">
              Priority
              <select
                className={inputClass}
                value={form.priority}
                onChange={(e) =>
                  update("priority", e.target.value as TaskPriority)
                }
              >
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium">
              Status
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => {
                  const status = e.target.value as TaskStatus;
                  setForm((previous) => ({
                    ...previous,
                    status,
                    progress:
                      status === "Completed"
                        ? 100
                        : Math.min(previous.progress, 99),
                  }));
                }}
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium">
              Start date
              <input
                required
                type="date"
                className={inputClass}
                value={form.startDate}
                onChange={(e) =>
                  update("startDate", e.target.value)
                }
              />
            </label>

            <label className="text-sm font-medium">
              Due date
              <input
                required
                type="date"
                min={form.startDate}
                className={inputClass}
                value={form.dueDate}
                onChange={(e) =>
                  update("dueDate", e.target.value)
                }
              />
            </label>
          </div>

          <label className="block text-sm font-medium">
            Progress: {form.progress}%
            <input
              type="range"
              min={0}
              max={form.status === "Completed" ? 100 : 99}
              disabled={form.status === "Completed"}
              value={form.progress}
              onChange={(e) =>
                update("progress", Number(e.target.value))
              }
              className="mt-3 w-full accent-[#514ed5]"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-lg bg-[#514ed5] px-5 py-2 text-sm font-semibold text-white"
            >
              {task ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
