
import { Suspense } from "react";
import { connection } from "next/server";

import TaskBoard from "@/components/tasks/task-board";

import {
  getTaskWorkspaceData,
} from "@/lib/hrm/task-data";
import { getHrmContext } from "@/lib/hrm/context";

export const instant = false;

async function TaskContent() {

  await connection();

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const databaseEnabled =
    process.env.HRM_TASKS_LIVE_ENABLED === "true";

  // Default safe development mode

  if (!databaseEnabled) {
    const context = await getHrmContext();
    if (!context.ok) {
      return <TaskAccessMessage message={context.error} />;
    }
    if (!context.canManage) {
      return <TaskAccessMessage message="Manager or admin access is required." />;
    }

    return (
      <TaskBoard
        today={today}
        mode="demo"
      />
    );
  }

  function TaskAccessMessage({ message }: { message: string }) {
    return (
      <main className="min-h-screen bg-[#f8f9fc] p-4 md:p-8">
        <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Task Management Unavailable</h1>
          <p role="alert" className="mt-3 text-sm leading-6 text-slate-500">{message}</p>
        </div>
      </main>
    );
  }

  // Database mode

  const workspace = await getTaskWorkspaceData();

  if (!workspace.ok) {
    return (
      <main className="min-h-screen bg-[#f8f9fc] p-4 md:p-8">

        <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">

          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-2xl font-bold text-red-600">
            !
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Task Management Unavailable
          </h1>

          <p
            role="alert"
            className="mt-3 text-sm leading-6 text-slate-500"
          >
            {workspace.error}
          </p>

          <p className="mt-4 text-xs text-slate-400">
            Contact your HRM administrator if the
            problem continues.
          </p>

        </div>

      </main>
    );
  }

  return (
    <TaskBoard
      today={today}
      mode="database"
      initialTasks={workspace.tasks}
      employees={workspace.employees}
      canManage={workspace.canManage}
    />
  );
}

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">

          <div className="text-center">

            <div className="mx-auto size-10 animate-spin rounded-full border-4 border-indigo-100 border-t-[#514ed5]" />

            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading Task Management...
            </p>

          </div>

        </div>
      }
    >
      <TaskContent />
    </Suspense>
  );
}
