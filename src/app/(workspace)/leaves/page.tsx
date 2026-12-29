import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import {
  LeaveDashboard,
  type LeaveEmployeeOption,
  type LeaveHoliday,
  type LeaveRecord,
} from "@/components/leaves/leave-dashboard";
import { getHrmContext } from "@/lib/hrm/context";
import { calculateLeaveDays, getLeaveYearRange, type LeaveDurationType } from "@/lib/hrm/leaves";

export const metadata: Metadata = { title: "Leave Management" };
export const instant = false;

export default function LeavesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-8 sm:py-9">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-[#e7e8ee]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div className="h-28 animate-pulse rounded-xl bg-white" key={i} />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl bg-white" />
        </main>
      }
    >
      <LeavesContent />
    </Suspense>
  );
}

async function LeavesContent() {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) {
    return <LeavesMessage message={context.error} title="Leave management unavailable" />;
  }

  // Query leave requests (with graceful fallback if extended migration columns are not yet applied)
  let leaveRows: Array<Record<string, unknown>> = [];
  const fullLeavesQuery = await context.supabase
    .from("leave_requests")
    .select(
      "id,employee_id,leave_type,start_date,end_date,duration_type,total_days,reason,status,review_note,reviewed_at,document_url,document_name,created_at",
    )
    .eq("organization_id", context.organizationId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (fullLeavesQuery.error) {
    const missingExtendedCols =
      fullLeavesQuery.error.code === "42703" ||
      fullLeavesQuery.error.code === "PGRST204" ||
      fullLeavesQuery.error.message.includes("duration_type");

    if (missingExtendedCols) {
      const coreQuery = await context.supabase
        .from("leave_requests")
        .select(
          "id,employee_id,leave_type,start_date,end_date,reason,status,review_note,reviewed_at,created_at",
        )
        .eq("organization_id", context.organizationId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (coreQuery.error) {
        return <LeavesMessage message={coreQuery.error.message} title="Could not load leave requests" />;
      }
      leaveRows = (coreQuery.data ?? []) as Array<Record<string, unknown>>;
    } else {
      const missingTable =
        fullLeavesQuery.error.code === "42P01" || fullLeavesQuery.error.code === "PGRST205";
      return (
        <LeavesMessage
          message={
            missingTable
              ? "Apply the HRM foundation migration to enable Leave Management."
              : "Check the authenticated HRM RLS policies and Supabase connection."
          }
          title={missingTable ? "HRM database setup required" : "Could not load leave requests"}
        />
      );
    }
  } else {
    leaveRows = (fullLeavesQuery.data ?? []) as Array<Record<string, unknown>>;
  }

  const [employeesRes, holidaysRes, settingsRes] = await Promise.all([
    context.supabase
      .from("employees")
      .select("id,first_name,last_name,employee_code,profile_id,status")
      .eq("organization_id", context.organizationId)
      .order("last_name"),
    context.supabase
      .from("holidays")
      .select("id,name,holiday_date")
      .eq("organization_id", context.organizationId)
      .order("holiday_date"),
    context.supabase
      .from("hrm_settings")
      .select("leave_year_start_month")
      .eq("organization_id", context.organizationId)
      .maybeSingle(),
  ]);

  const rawEmployees = employeesRes.data ?? [];
  const employeeMap = new Map(
    rawEmployees.map((emp) => [
      emp.id,
      {
        name: `${emp.first_name} ${emp.last_name}`.trim(),
        code: emp.employee_code,
        profile_id: emp.profile_id ?? null,
      },
    ]),
  );

  const activeEmployees: LeaveEmployeeOption[] = rawEmployees
    .filter((emp) => emp.status === "active")
    .map((emp) => ({
      id: emp.id,
      name: `${emp.first_name} ${emp.last_name}`.trim(),
      code: emp.employee_code,
      profile_id: emp.profile_id ?? null,
    }));

  const currentEmployee = rawEmployees.find((emp) => emp.profile_id === context.user.id);
  const leaveYear = getLeaveYearRange(settingsRes.data?.leave_year_start_month ?? 1);

  const leaves: LeaveRecord[] = leaveRows.map((row) => {
    const emp = employeeMap.get(String(row.employee_id));
    const startDate = String(row.start_date ?? "");
    const endDate = String(row.end_date ?? "");
    const durationType: LeaveDurationType =
      row.duration_type === "half_day" ? "half_day" : "full_day";
    const totalDays =
      typeof row.total_days === "number" && row.total_days > 0
        ? row.total_days
        : calculateLeaveDays(startDate, endDate, durationType);

    return {
      id: String(row.id),
      employee_id: String(row.employee_id),
      employee_name: emp?.name ?? "Employee",
      employee_code: emp?.code ?? "—",
      employee_profile_id: emp?.profile_id ?? null,
      leave_type: String(row.leave_type ?? "personal"),
      start_date: startDate,
      end_date: endDate,
      duration_type: durationType,
      total_days: totalDays,
      reason: String(row.reason ?? ""),
      status: String(row.status ?? "pending"),
      review_note: typeof row.review_note === "string" ? row.review_note : null,
      reviewed_at: typeof row.reviewed_at === "string" ? row.reviewed_at : null,
      document_url: typeof row.document_url === "string" ? row.document_url : null,
      document_name: typeof row.document_name === "string" ? row.document_name : null,
      created_at: String(row.created_at ?? ""),
    };
  });

  const holidays: LeaveHoliday[] = (holidaysRes.data ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    holiday_date: h.holiday_date,
  }));

  return (
    <LeaveDashboard
      canManage={context.canManage}
      currentEmployeeId={currentEmployee?.id ?? null}
      currentUserId={context.user.id}
      employees={activeEmployees}
      holidays={holidays}
      leaveYearEnd={leaveYear.end}
      leaveYearLabel={leaveYear.label}
      leaveYearStart={leaveYear.start}
      leaves={leaves}
    />
  );
}

function LeavesMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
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
