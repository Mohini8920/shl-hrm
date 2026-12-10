
"use client";

import {
  useState,
  useRef,
  type FormEvent,
} from "react";

import {
  DEMO_EMPLOYEES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskInput,
  type TaskPriority,
  type TaskStatus,
  type TaskMode,
} from "@/lib/hrm/task-types";

import type {
  TaskEmployee,
} from "@/lib/hrm/task-data-types";

type TaskFormProps = {
  task?: Task;
  today: string;
  mode?: TaskMode;
  employees?: TaskEmployee[];
  onSave: (
    data: TaskInput
  ) => void | Promise<void>;
  onClose: () => void;
};

export default function TaskForm({
  task,
  today,
  mode = "demo",
  employees = [],
  onSave,
  onClose,
}: TaskFormProps) {

  const [form, setForm] = useState<TaskInput>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    employeeId: task?.employeeId ?? "",
    assignedTo: task?.assignedTo ?? "",
    priority: task?.priority ?? "Medium",
    status: task?.status ?? "To Do",
    progress: task?.progress ?? 0,
    startDate: task?.startDate ?? today,
    dueDate: task?.dueDate ?? "",
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submitting = useRef(false);

  const employeeOptions =
    mode === "demo"
      ? DEMO_EMPLOYEES.map((name) => ({
          id: name,
          fullName: name,
          employeeCode: "",
        }))
      : employees;

  const selectedEmployee =
    mode === "demo"
      ? form.assignedTo
      : form.employeeId ?? "";

  function update<K extends keyof TaskInput>(
    key: K,
    value: TaskInput[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  }


    function selectEmployee(id: string) {
  const employee = employeeOptions.find(
    (item) => item.id === id
  );

  const isCurrentAssignee =
    mode === "database" &&
    Boolean(task?.employeeId) &&
    id === task?.employeeId;

  setForm((previous) => ({
    ...previous,

    employeeId:
      mode === "database"
        ? employee?.id ??
          (isCurrentAssignee ? id : "")
        : "",

    assignedTo:
      employee?.fullName ??
      (isCurrentAssignee
        ? task?.assignedTo ?? ""
        : ""),
  }));

  setError("");
}


  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting.current) return;

    if (!form.title.trim() || !selectedEmployee) {
      setError(
        "Please enter a title and select an employee."
      );
      return;
    }

    if (!form.startDate || !form.dueDate) {
      setError("Please select both dates.");
      return;
    }

    if (form.dueDate < form.startDate) {
      setError(
        "Due date cannot be before the start date."
      );
      return;
    }

    if (
      mode === "database" &&
      !employees.some(
        (employee) =>
          employee.id === form.employeeId
      ) &&
      form.employeeId !== task?.employeeId
    ) {
      setError("Select a valid employee.");
      return;
    }

    submitting.current = true;
    setSaving(true);
    setError("");

    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        progress:
          form.status === "Completed"
            ? 100
            : Math.min(form.progress, 99),
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save task. Please try again."
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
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

          <h2
            id="task-form-title"
            className="text-xl font-bold"
          >
            {task ? "Edit Task" : "Create New Task"}
          </h2>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="text-sm text-slate-500 disabled:opacity-50"
          >
            Close
          </button>

        </div>

        <form onSubmit={submit}>

          <fieldset
            disabled={saving}
            className="space-y-4 disabled:opacity-70"
          >

            <label className="block text-sm font-medium">
              Task title

              <input
                autoFocus
                required
                maxLength={150}
                className={inputClass}
                value={form.title}
                onChange={(e) =>
                  update("title", e.target.value)
                }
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
                value={selectedEmployee}
                onChange={(e) =>
                  selectEmployee(e.target.value)
                }
              >

                <option value="">
                  Select employee
                </option>

                {mode === "database" &&
                  task?.employeeId &&
                  !employees.some(
                    (employee) =>
                      employee.id === task.employeeId
                  ) && (
                    <option value={task.employeeId}>
                      {task.assignedTo} (Current assignee — unavailable for new assignments)
                    </option>
                  )}

                {employeeOptions.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                  >
                    {employee.fullName}
                    {employee.employeeCode
                      ? ` (${employee.employeeCode})`
                      : ""}
                  </option>
                ))}

              </select>

            </label>

            {mode === "database" &&
              employees.length === 0 && (
                <p className="text-xs text-amber-600">
                  No active employees available for
                  new assignments.
                </p>
              )}

            <div className="grid grid-cols-2 gap-4">

              <label className="text-sm font-medium">
                Priority

                <select
                  className={inputClass}
                  value={form.priority}
                  onChange={(e) =>
                    update(
                      "priority",
                      e.target.value as TaskPriority
                    )
                  }
                >
                  {TASK_PRIORITIES.map((priority) => (
                    <option key={priority}>
                      {priority}
                    </option>
                  ))}
                </select>

              </label>

              <label className="text-sm font-medium">
                Status

                <select
                  className={inputClass}
                  value={form.status}
                  onChange={(e) => {
                    const status =
                      e.target.value as TaskStatus;

                    setForm((previous) => ({
                      ...previous,
                      status,
                      progress:
                        status === "Completed"
                          ? 100
                          : Math.min(
                              previous.progress,
                              99
                            ),
                    }));
                  }}
                >

                  {TASK_STATUSES.map((status) => (
                    <option key={status}>
                      {status}
                    </option>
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
                    update(
                      "startDate",
                      e.target.value
                    )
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
                    update(
                      "dueDate",
                      e.target.value
                    )
                  }
                />

              </label>

            </div>

            <label className="block text-sm font-medium">
              Progress: {form.progress}%

              <input
                type="range"
                min={0}
                max={
                  form.status === "Completed"
                    ? 100
                    : 99
                }
                disabled={
                  form.status === "Completed"
                }
                value={form.progress}
                onChange={(e) =>
                  update(
                    "progress",
                    Number(e.target.value)
                  )
                }
                className="mt-3 w-full accent-[#514ed5]"
              />

            </label>

          </fieldset>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-3 border-t pt-4">

            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#514ed5] px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >

              {saving
                ? "Saving..."
                : task
                  ? "Save Changes"
                  : "Create Task"}

            </button>

          </div>

        </form>

      </section>

    </div>
  );
}
