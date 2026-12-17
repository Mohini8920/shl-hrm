
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import TaskStats from "./task-stats";
import TaskCard from "./task-card";
import TaskForm from "./task-form";

import {
  createTask as createDatabaseTask,
  updateTask as updateDatabaseTask,
  deleteTask as deleteDatabaseTask,
  updateTaskStatus,
} from "@/app/(workspace)/tasks/actions";

import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  DEMO_EMPLOYEES,
  type Task,
  type TaskInput,
  type TaskStatus,
  type TaskMode,
} from "@/lib/hrm/task-types";

import type {
  TaskEmployee,
} from "@/lib/hrm/task-data-types";

const statusColors = {
  "To Do": "bg-slate-400",
  "In Progress": "bg-amber-500",
  "In Review": "bg-indigo-500",
  Completed: "bg-emerald-500",
};

type TaskBoardProps = {
  today: string;
  mode?: TaskMode;
  initialTasks?: Task[];
  employees?: TaskEmployee[];
  canManage?: boolean;
};

export default function TaskBoard({
  today,
  mode = "demo",
  initialTasks = [],
  employees = [],
  canManage = false,
}: TaskBoardProps) {

  const router = useRouter();

  const [demoTasks, setDemoTasks] = useState<Task[]>([]);

  const tasks =
    mode === "demo" ? demoTasks : initialTasks;

  const managementAllowed =
    mode === "demo" || canManage;

  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [employee, setEmployee] = useState("All");

  const [view, setView] =
    useState<"board" | "list">("board");

  const [formOpen, setFormOpen] = useState(false);

  const [editingTask, setEditingTask] =
    useState<Task>();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const operationRunning = useRef(false);

  // =====================================
  // EMPLOYEE FILTER OPTIONS
  // =====================================

  const employeeOptions = new Map<string, string>();

  if (mode === "demo") {
    for (const name of DEMO_EMPLOYEES) {
      employeeOptions.set(name, name);
    }
  } else {
    for (const item of employees) {
      employeeOptions.set(
        item.id,
        `${item.fullName} (${item.employeeCode})`
      );
    }

    for (const task of tasks) {
      if (
        task.employeeId &&
        !employeeOptions.has(task.employeeId)
      ) {
        employeeOptions.set(
          task.employeeId,
          task.assignedTo
        );
      }
    }
  }

  // =====================================
  // FORM MANAGEMENT
  // =====================================

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function openCreateForm() {
    if (!managementAllowed || operationRunning.current) {
      return;
    }

    clearMessages();
    setEditingTask(undefined);
    setFormOpen(true);
  }

  function editTask(task: Task) {
    if (!managementAllowed || operationRunning.current) {
      return;
    }

    clearMessages();
    setEditingTask(task);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingTask(undefined);
  }

  // =====================================
  // DATABASE OPERATION HANDLER
  // =====================================

  async function runDatabaseOperation(
    operation: () => Promise<{
      success?: string;
      error?: string;
    }>
  ) {
    if (!managementAllowed) {
      throw new Error("Manager access is required.");
    }

    if (operationRunning.current) {
      throw new Error(
        "Another operation is already running."
      );
    }

    operationRunning.current = true;
    setBusy(true);
    clearMessages();

    try {
      const result = await operation();

      if (result.error) {
        throw new Error(result.error);
      }

      if (!result.success) {
        throw new Error(
          "The operation could not be confirmed."
        );
      }

      setSuccess(result.success);

      router.refresh();

    } finally {
      operationRunning.current = false;
      setBusy(false);
    }
  }

  // =====================================
  // CREATE AND UPDATE TASK
  // =====================================

  async function saveTask(data: TaskInput) {

    if (!managementAllowed) {
      throw new Error("Manager access is required.");
    }

    clearMessages();

    if (mode === "database") {

      const payload = {
        title: data.title,
        description: data.description,
        employeeId: data.employeeId,
        priority: data.priority,
        status: data.status,
        progress: data.progress,
        startDate: data.startDate,
        dueDate: data.dueDate,
      };

      await runDatabaseOperation(() =>
        editingTask
          ? updateDatabaseTask(
              editingTask.id,
              payload
            )
          : createDatabaseTask(payload)
      );

    } else {

      const now = new Date().toISOString();

      if (editingTask) {

        setDemoTasks((previous) =>
          previous.map((task) =>
            task.id === editingTask.id
              ? {
                  ...task,
                  ...data,
                  updatedAt: now,
                  completedAt:
                    data.status === "Completed"
                      ? task.completedAt ?? now
                      : null,
                }
              : task
          )
        );

        setSuccess("Demo task updated successfully.");

      } else {

        const newTask: Task = {
          ...data,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
          completedAt:
            data.status === "Completed"
              ? now
              : null,
        };

        setDemoTasks((previous) => [
          ...previous,
          newTask,
        ]);

        setSuccess("Demo task created successfully.");
      }
    }

    closeForm();
  }

  // =====================================
  // DELETE TASK
  // =====================================

  async function deleteTask(id: string) {

    if (!managementAllowed || operationRunning.current) {
      return;
    }

    if (!window.confirm("Delete this task?")) {
      return;
    }

    clearMessages();

    try {

      if (mode === "database") {

        await runDatabaseOperation(() =>
          deleteDatabaseTask(id)
        );

      } else {

        setDemoTasks((previous) =>
          previous.filter((task) => task.id !== id)
        );

        setSuccess("Demo task deleted successfully.");
      }

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete task."
      );
    }
  }

  // =====================================
  // UPDATE TASK STATUS
  // =====================================

  async function changeStatus(
    id: string,
    status: TaskStatus
  ) {

    if (!managementAllowed || operationRunning.current) {
      return;
    }

    clearMessages();

    try {

      if (mode === "database") {

        await runDatabaseOperation(() =>
          updateTaskStatus(id, status)
        );

      } else {

        const now = new Date().toISOString();

        setDemoTasks((previous) =>
          previous.map((task) =>
            task.id === id
              ? {
                  ...task,
                  status,
                  progress:
                    status === "Completed"
                      ? 100
                      : Math.min(task.progress, 99),
                  completedAt:
                    status === "Completed"
                      ? task.completedAt ?? now
                      : null,
                  updatedAt: now,
                }
              : task
          )
        );

        setSuccess("Demo task status updated.");
      }

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Unable to update task status."
      );
    }
  }

  // =====================================
  // SEARCH AND FILTER
  // =====================================

  const filteredTasks = tasks.filter((task) => {

    const query = search.trim().toLowerCase();

    const matchesSearch =
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.assignedTo.toLowerCase().includes(query);

    const employeeKey =
      mode === "database"
        ? task.employeeId
        : task.assignedTo;

    return (
      matchesSearch &&
      (priority === "All" ||
        task.priority === priority) &&
      (employee === "All" ||
        employeeKey === employee)
    );
  });

  const controlClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 disabled:opacity-50";

  // =====================================
  // DASHBOARD UI
  // =====================================

  return (
    <main className="min-h-screen bg-[#f8f9fc] p-4 md:p-8">

      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="text-xs font-semibold tracking-widest text-[#514ed5]">
            SOCIAL HOUSE LEARNING / HRM
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Task Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Organize, assign and track your team&apos;s tasks.
          </p>

        </div>

        {managementAllowed && (
          <button
            type="button"
            disabled={busy || (
              mode === "database" &&
              employees.length === 0
            )}
            onClick={openCreateForm}
            className="rounded-xl bg-[#514ed5] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            + Create Task
          </button>
        )}

      </header>

      {/* MODE INFORMATION */}

      {mode === "demo" ? (
        <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-700">
          Development preview: fictional employees
          and temporary task data. Changes are not
          saved to Supabase.
        </div>
      ) : (
        <div className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-700">
          Database mode —{" "}
          {managementAllowed
            ? "Manager access"
            : "Read-only access"}
        </div>
      )}

      {mode === "database" &&
        managementAllowed &&
        employees.length === 0 && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
            No active employees are available for
            new task assignments.
          </p>
        )}

      {/* NOTIFICATIONS */}

      {success && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          {success}

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error message"
          >
            ✕
          </button>
        </div>
      )}

      {busy && (
        <p
          role="status"
          className="mb-4 text-sm text-indigo-600"
        >
          Processing task operation...
        </p>
      )}

      <TaskStats tasks={tasks} today={today} />

      {/* FILTERS */}

      <section className="my-7 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">

        <input
          aria-label="Search tasks"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className={`${controlClass} min-w-40 flex-1`}
        />

        <select
          aria-label="Filter by priority"
          className={controlClass}
          value={priority}
          onChange={(e) =>
            setPriority(e.target.value)
          }
        >
          <option value="All">
            All priorities
          </option>

          {TASK_PRIORITIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <select
          aria-label="Filter by employee"
          className={controlClass}
          value={employee}
          onChange={(e) =>
            setEmployee(e.target.value)
          }
        >
          <option value="All">
            All employees
          </option>

          {Array.from(employeeOptions).map(
            ([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            )
          )}
        </select>

        <button
          type="button"
          onClick={() => {
            setSearch("");
            setPriority("All");
            setEmployee("All");
          }}
          className="rounded-lg px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
        >
          Reset filters
        </button>

        <div className="flex rounded-lg bg-slate-100 p-1">

          <button
            type="button"
            onClick={() => setView("board")}
            className={`rounded-md px-4 py-2 text-xs font-medium ${
              view === "board"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500"
            }`}
          >
            Board
          </button>

          <button
            type="button"
            onClick={() => setView("list")}
            className={`rounded-md px-4 py-2 text-xs font-medium ${
              view === "list"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500"
            }`}
          >
            List
          </button>

        </div>

      </section>

      {/* KANBAN BOARD */}

      {view === "board" ? (

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">

          {TASK_STATUSES.map((status) => {

            const columnTasks =
              filteredTasks.filter(
                (task) => task.status === status
              );

            return (

              <section
                key={status}
                className="min-h-72 rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
              >

                <div className="mb-4 flex items-center gap-2 p-2">

                  <span
                    className={`size-2.5 rounded-full ${statusColors[status]}`}
                  />

                  <h2 className="text-sm font-semibold">
                    {status}
                  </h2>

                  <span className="ml-auto rounded-full bg-white px-2 py-1 text-xs text-slate-500">
                    {columnTasks.length}
                  </span>

                </div>

                <div className="space-y-3">

                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      today={today}
                      canManage={managementAllowed}
                      busy={busy}
                      onEdit={editTask}
                      onDelete={deleteTask}
                      onStatusChange={changeStatus}
                    />
                  ))}

                  {columnTasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-400">
                      No tasks
                    </div>
                  )}

                </div>

              </section>
            );
          })}

        </div>

      ) : (

        /* LIST VIEW */

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-slate-500">

              <tr>
                {[
                  "Task",
                  "Employee",
                  "Priority",
                  "Status",
                  "Progress",
                  "Deadline",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="p-4 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>

            </thead>

            <tbody>

              {filteredTasks.map((task) => (

                <tr key={task.id} className="border-t">

                  <td className="p-4 font-medium">
                    {task.title}
                  </td>

                  <td className="p-4">
                    {task.assignedTo}
                  </td>

                  <td className="p-4">
                    {task.priority}
                  </td>

                  <td className="p-4">

                    {managementAllowed ? (

                      <select
                        aria-label={`Status of ${task.title}`}
                        value={task.status}
                        disabled={busy}
                        onChange={(e) =>
                          changeStatus(
                            task.id,
                            e.target.value as TaskStatus
                          )
                        }
                        className={controlClass}
                      >

                        {TASK_STATUSES.map((status) => (
                          <option key={status}>
                            {status}
                          </option>
                        ))}

                      </select>

                    ) : (
                      task.status
                    )}

                  </td>

                  <td className="p-4">
                    {task.progress}%
                  </td>

                  <td className="p-4">
                    {task.dueDate}
                  </td>

                  <td className="whitespace-nowrap p-4">

                    {managementAllowed ? (

                      <>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => editTask(task)}
                          className="mr-3 text-indigo-600 disabled:opacity-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            deleteTask(task.id)
                          }
                          className="text-red-600 disabled:opacity-50"
                        >
                          Delete
                        </button>

                      </>

                    ) : (
                      <span className="text-xs text-slate-400">
                        Read only
                      </span>
                    )}

                  </td>

                </tr>

              ))}

              {filteredTasks.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="p-10 text-center text-slate-400"
                  >
                    No tasks found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      )}

      {/* TASK FORM */}

      {formOpen && managementAllowed && (
        <TaskForm
          task={editingTask}
          today={today}
          mode={mode}
          employees={employees}
          onSave={saveTask}
          onClose={closeForm}
        />
      )}

    </main>
  );
}
