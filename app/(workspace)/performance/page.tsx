import { Suspense } from "react";

import { connection } from "next/server";

import PerformanceDashboard from
  "@/components/performance/performance-dashboard";
import { getPerformanceWorkspaceData } from "@/lib/hrm/performance-data";
import { getHrmContext } from "@/lib/hrm/context";

export const instant = false;

async function PerformanceContent() {
  await connection();

  const today = new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  ).format(new Date());

  const databaseEnabled =
    process.env.HRM_PERFORMANCE_LIVE_ENABLED === "true";

  if (!databaseEnabled) {
    const context = await getHrmContext();
    if (!context.ok) {
      return <PerformanceAccessMessage message={context.error} />;
    }
    if (!context.canManage) {
      return <PerformanceAccessMessage message="Manager or admin access is required." />;
    }

    return (
      <PerformanceDashboard
        today={today}
        mode="demo"
      />
    );
  }

  function PerformanceAccessMessage({ message }: { message: string }) {
    return (
      <main className="min-h-screen bg-[#f8f9fc] p-4 md:p-8">
        <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Performance Management Unavailable</h1>
          <p role="alert" className="mt-3 text-sm text-slate-500">{message}</p>
        </div>
      </main>
    );
  }

  const workspace = await getPerformanceWorkspaceData();

  if (!workspace.ok) {
    return (
      <main className="min-h-screen bg-[#f8f9fc] p-4 md:p-8">
        <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Performance Management Unavailable
          </h1>
          <p role="alert" className="mt-3 text-sm text-slate-500">
            {workspace.error}
          </p>
        </div>
      </main>
    );
  }

  return (
    <PerformanceDashboard
      today={today}
      mode="database"
      initialEmployees={workspace.employees}
      initialTasks={workspace.tasks}
      initialReviews={workspace.reviews}
      activeEmployeeIds={workspace.activeEmployeeIds}
      limitation={workspace.limitation}
    />
  );
}

export default function PerformancePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">
          <div className="text-center">
            <div className="mx-auto size-10 animate-spin rounded-full border-4 border-indigo-100 border-t-[#514ed5]" />

            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading Performance Management...
            </p>
          </div>
        </div>
      }
    >
      <PerformanceContent />
    </Suspense>
  );
}