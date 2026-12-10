
"use client";

import { useState } from "react";

import TaskStats from "./task-stats";
import TaskCard from "./task-card";
import TaskForm from "./task-form";

import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  DEMO_EMPLOYEES,
  type Task,
  type TaskInput,
  type TaskStatus,
} from "@/lib/hrm/task-types";

const statusColors = {
  "To Do": "bg-slate-400",
  "In Progress": "bg-amber-500",
  "In Review": "bg-indigo-500",
  Completed: "bg-emerald-500",
};

export default function TaskBoard({
  today,
}: {
  today: string;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [employee, setEmployee] = useState("All");
  const [view, setView] = useState<"board" | "list">("board");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task>();

  function createTask() {
    setEditingTask(undefined);
    setFormOpen(true);
  }

  function editTask(task: Task) {
    setEditingTask(task);
    setFormOpen(true);
  }

  function saveTask(data: TaskInput) {
    if (editingTask) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingTask.id
            ? { ...task, ...data }
            : task
        )
      );
    } else {
      const newTask: Task = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };

      setTasks((previous) => [...previous, newTask]);
    }

    setFormOpen(false);
    setEditingTask(undefined);
  }

  function deleteTask(id: string) {
    if (!window.confirm("Delete this task?")) return;

    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );
  }

  function changeStatus(id: string, status: TaskStatus) {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? {
              ...task,
              status,
              progress:
                status === "Completed"
                  ? 100
                  : Math.min(task.progress, 99),
            }
          : task
      )
    );
  }

  const filteredTasks = tasks.filter((task) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.assignedTo.toLowerCase().includes(query);

    return (
      matchesSearch &&
      (priority === "All" || task.priority === priority) &&
      (employee === "All" || task.assignedTo === employee)
    );
  });

  const controlClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500";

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

        <button
          onClick={createTask}
          className="rounded-xl bg-[#514ed5] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          + Create Task
        </button>
      </header>

      <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-700">
        Development preview: fictional employees and temporary
        task data. Changes are not saved to Supabase.
      </div>

      <TaskStats tasks={tasks} today={today} />

      <section className="my-7 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          aria-label="Search tasks"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${controlClass} min-w-40 flex-1`}
        />

        <select
          aria-label="Filter by priority"
          className={controlClass}
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="All">All priorities</option>
          {TASK_PRIORITIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <select
          aria-label="Filter by employee"
          className={controlClass}
          value={employee}
          onChange={(e) => setEmployee(e.target.value)}
        >
          <option value="All">All employees</option>
          {DEMO_EMPLOYEES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <div className="flex rounded-lg bg-slate-100 p-1">
          <button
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

      {view === "board" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {TASK_STATUSES.map((status) => {
            const columnTasks = filteredTasks.filter(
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
                  <th key={heading} className="p-4 font-medium">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id} className="border-t">
                  <td className="p-4 font-medium">{task.title}</td>
                  <td className="p-4">{task.assignedTo}</td>
                  <td className="p-4">{task.priority}</td>
                  <td className="p-4">
                    <select
                      aria-label={`Status of ${task.title}`}
                      value={task.status}
                      onChange={(e) =>
                        changeStatus(
                          task.id,
                          e.target.value as TaskStatus
                        )
                      }
                      className={controlClass}
                    >
                      {TASK_STATUSES.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4">{task.progress}%</td>
                  <td className="p-4">{task.dueDate}</td>
                  <td className="whitespace-nowrap p-4">
                    <button
                      onClick={() => editTask(task)}
                      className="mr-3 text-indigo-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="text-red-600"
                    >
                      Delete
                    </button>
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

      {formOpen && (
        <TaskForm
          task={editingTask}
          today={today}
          onSave={saveTask}
          onClose={() => setFormOpen(false)}
        />
      )}
    </main>
  );
}
