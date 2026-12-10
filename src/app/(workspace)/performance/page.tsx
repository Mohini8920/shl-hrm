import { Suspense } from "react";

import { connection } from "next/server";

import PerformanceDashboard from
  "@/components/performance/performance-dashboard";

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

  return (
    <PerformanceDashboard today={today} />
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