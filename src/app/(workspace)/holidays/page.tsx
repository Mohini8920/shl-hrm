import type { Metadata } from "next";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";
import { getTodayIsoInTimezone } from "@/lib/holidays/date-utils";
import { SUPPORTED_DATASET_YEARS } from "@/lib/holidays/indian-holidays-dataset";
import { getHolidayPermissions } from "@/lib/holidays/permissions";
import {
  ensureIndiaHolidaysSeeded,
  fetchOrganizationHolidays,
} from "@/lib/holidays/queries";
import { HolidayCalendarModule } from "@/components/holidays/holiday-calendar-module";

export const metadata: Metadata = {
  title: "Holiday Calendar",
};

export const instant = false;

export default async function HolidaysPage() {
  await connection();

  const context = await getHrmContext();
  if (!context.ok) {
    return (
      <HolidayStatusMessage
        title="Holiday calendar unavailable"
        message={context.error}
      />
    );
  }

  const [holidaysResponse, permissions] = await Promise.all([
    fetchOrganizationHolidays(context.supabase, context.organizationId),
    getHolidayPermissions(context.supabase, context.organizationId),
  ]);

  if (!holidaysResponse.ok) {
    return (
      <HolidayStatusMessage
        title="Holiday calendar unavailable"
        message={holidaysResponse.message}
      />
    );
  }

  let holidays = holidaysResponse.holidays;

  // Ensure verified Pan-India 2026–2028 holiday datasets are populated in Supabase
  // without creating duplicates or re-adding individually deleted events.
  if (permissions.canManage) {
    const ensured = await ensureIndiaHolidaysSeeded(
      context.supabase,
      context.organizationId,
      holidays,
      holidaysResponse.extensionMigrationPending,
      [...SUPPORTED_DATASET_YEARS],
    );
    holidays = ensured.holidays;
  }

  const todayIso = getTodayIsoInTimezone(holidaysResponse.timezone);

  return (
    <HolidayCalendarModule
      holidays={holidays}
      organizationName={context.organizationName}
      permissions={permissions}
      timezone={holidaysResponse.timezone}
      todayIso={todayIso}
    />
  );
}

function HolidayStatusMessage({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-6 backdrop-blur-xl">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0 text-amber-800" size={18} />
          <div>
            <h1 className="text-sm font-semibold text-amber-950">{title}</h1>
            <p className="mt-1 text-sm leading-6 text-amber-900">{message}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
