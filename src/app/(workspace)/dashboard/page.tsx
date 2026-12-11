import type { Metadata } from "next";
import { connection } from "next/server";
import { Activity, CalendarCheck, CalendarClock, LogOut, UsersRound } from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";
import { logoutAction } from "@/app/login/actions";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage() {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) return <Message title="Dashboard unavailable" message={context.error} />;

  const settings = await context.supabase
    .from("hrm_settings")
    .select("timezone")
    .eq("organization_id", context.organizationId)
    .maybeSingle();
  const timezone = settings.data?.timezone ?? "Asia/Kolkata";
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = dateParts.find((part) => part.type === "year")?.value;
  const month = dateParts.find((part) => part.type === "month")?.value;
  const day = dateParts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    throw new Error("Could not determine today's date in the configured HRM timezone.");
  }
  const today = `${year}-${month}-${day}`;

  const [employees, activeEmployees, departments, todayAttendance, pendingLeaves, upcomingHolidays, recentLeaves] =
    await Promise.all([
      context.supabase.from("employees").select("id", { count: "exact", head: true }).eq("organization_id", context.organizationId),
      context.supabase.from("employees").select("id", { count: "exact", head: true }).eq("organization_id", context.organizationId).eq("status", "active"),
      context.supabase.from("departments").select("id", { count: "exact", head: true }).eq("organization_id", context.organizationId),
      context.supabase.from("attendance").select("id", { count: "exact", head: true }).eq("organization_id", context.organizationId).eq("work_date", today),
      context.supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("organization_id", context.organizationId).eq("status", "pending"),
      context.supabase.from("holidays").select("id,name,holiday_date").eq("organization_id", context.organizationId).gte("holiday_date", today).order("holiday_date").limit(5),
      context.supabase.from("leave_requests").select("id,leave_type,start_date,end_date,status,created_at").eq("organization_id", context.organizationId).order("created_at", { ascending: false }).limit(5),
    ]);
  const errors = [settings.error, employees.error, activeEmployees.error, departments.error, todayAttendance.error, pendingLeaves.error, upcomingHolidays.error, recentLeaves.error].filter(Boolean);
  if (errors.length) {
    const missing = errors.some((error) => error?.code === "42P01" || error?.code === "PGRST205");
    console.error("Could not load HRM dashboard:", errors.map((error) => error?.message));
    return (
      <Message
        title={missing ? "HRM database setup required" : "Dashboard data unavailable"}
        message={missing ? "Apply the HRM foundation and authentication migrations to the isolated Supabase project." : "Check the Supabase connection and organization-level RLS policies."}
      />
    );
  }

  const metrics = context.canManage
    ? [
        { label: "Employees", value: employees.count ?? 0, icon: UsersRound, tone: "bg-[#f0efff] text-[#514ed5]" },
        { label: "Active employees", value: activeEmployees.count ?? 0, icon: Activity, tone: "bg-[#eaf7f0] text-[#27875c]" },
        { label: "Departments", value: departments.count ?? 0, icon: UsersRound, tone: "bg-[#edf5ff] text-[#3976c5]" },
        { label: "Attendance today", value: todayAttendance.count ?? 0, icon: CalendarCheck, tone: "bg-[#fff5e7] text-[#bd761e]" },
        { label: "Pending leave requests", value: pendingLeaves.count ?? 0, icon: CalendarClock, tone: "bg-[#fff0ef] text-[#c44740]" },
      ]
    : [
        { label: "My attendance today", value: todayAttendance.count ?? 0, icon: CalendarCheck, tone: "bg-[#fff5e7] text-[#bd761e]" },
        { label: "My pending leave requests", value: pendingLeaves.count ?? 0, icon: CalendarClock, tone: "bg-[#fff0ef] text-[#c44740]" },
      ];

  return (
    <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9">
      <p className="text-xs font-medium text-[#828795]">HRM / Overview</p>
      <header className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em]">Dashboard</h1>
          <p className="mt-1 text-sm text-[#7b808d]">
            {context.canManage ? "Live workforce overview from your SHL organization." : "Your personal HRM overview."}
          </p>
        </div>

        <form action={logoutAction}>
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e8eaf0] bg-white px-4 text-xs font-semibold text-[#252833] shadow-2xs transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={14} />
            Logout
          </button>
        </form>
      </header>
      <section aria-label="HRM metrics" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <article className="rounded-xl border border-[#e8eaf0] bg-white p-4 sm:p-5" key={label}>
            <span className={`flex size-9 items-center justify-center rounded-lg ${tone}`}><Icon size={17} /></span>
            <p className="mt-5 text-2xl font-semibold tracking-tight">{value.toLocaleString()}</p>
            <p className="mt-1 text-xs text-[#858a97]">{label}</p>
          </article>
        ))}
      </section>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
          <h2 className="text-sm font-semibold">Upcoming holidays</h2>
          {(upcomingHolidays.data ?? []).length === 0 ? (
            <p className="mt-5 rounded-lg border border-dashed border-[#e4e6ec] p-8 text-center text-sm text-[#858a97]">No upcoming holidays found.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#f0f1f4]">
              {upcomingHolidays.data?.map((holiday) => (
                <li className="flex justify-between gap-4 py-3 text-sm" key={holiday.id}>
                  <span>{holiday.name}</span><time className="text-[#858a97]" dateTime={holiday.holiday_date}>{holiday.holiday_date}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
          <h2 className="text-sm font-semibold">Recent leave requests</h2>
          {(recentLeaves.data ?? []).length === 0 ? (
            <p className="mt-5 rounded-lg border border-dashed border-[#e4e6ec] p-8 text-center text-sm text-[#858a97]">No leave requests found.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#f0f1f4]">
              {recentLeaves.data?.map((leave) => (
                <li className="flex items-center justify-between gap-4 py-3 text-sm" key={leave.id}>
                  <span className="capitalize">{leave.leave_type} · {leave.start_date} – {leave.end_date}</span>
                  <span className="rounded-full bg-[#f2f3f6] px-2.5 py-1 text-xs capitalize text-[#646a78]">{leave.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function Message({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h1 className="text-sm font-semibold text-amber-950">{title}</h1>
        <p className="mt-1 text-sm leading-6 text-amber-900">{message}</p>
      </section>
    </main>
  );
}