import type { Metadata } from "next";
import { connection } from "next/server";
import { getHrmContext } from "@/lib/hrm/context";
import { getUpcomingHolidays } from "@/lib/holidays/date-utils";
import { fetchOrganizationHolidays } from "@/lib/holidays/queries";
import { Dashboard } from "./dashboard";
import { loadPeople } from "./people-data";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage() {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) return <Message title="Dashboard unavailable" message={context.error} />;

  const { supabase, organizationId, canManage } = context;
  const settings = await supabase.from("hrm_settings")
    .select("timezone,hours_per_day").eq("organization_id", organizationId).maybeSingle();
  const timeZone = settings.data?.timezone ?? "Asia/Kolkata";
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const part = (name: string) => parts.find((item) => item.type === name)!.value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const clock = `${part("hour")}:${part("minute")}`;
  const hoursPerDay = Number(settings.data?.hours_per_day ?? 8);

  const [directory, departments, attendance, pending, holidays, leaves] = await Promise.all([
    canManage ? loadPeople(context, today, clock, hoursPerDay) : null,
    canManage ? supabase.from("departments").select("id", { count: "exact", head: true }).eq("organization_id", organizationId) : null,
    supabase.from("attendance").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("work_date", today),
    supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("status", "pending"),
    fetchOrganizationHolidays(supabase, organizationId),
    supabase.from("leave_requests").select("id,leave_type,start_date,end_date,status").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(5),
  ]);

  if (!holidays.ok) return <Message title="Holiday calendar unavailable" message={holidays.message} />;
  const errors = [settings, directory, departments, attendance, pending, leaves]
    .map((result) => result?.error).filter((error) => !!error);
  if (errors.length) {
    const missing = errors.some((error) => error.code === "42P01" || error.code === "PGRST205");
    console.error("Could not load HRM dashboard:", errors.map((error) => error.message));
    return (
      <Message
        title={missing ? "HRM database setup required" : "Dashboard data unavailable"}
        message={missing ? "Apply the HRM foundation and authentication migrations to the isolated Supabase project." : "Check the Supabase connection and organization-level RLS policies."}
      />
    );
  }

  return (
    <Dashboard
      people={directory?.people ?? null}
      departments={departments?.count ?? 0}
      attendance={attendance.count ?? 0}
      pending={pending.count ?? 0}
      holidays={getUpcomingHolidays(holidays.holidays, today, 5).map(({holiday, occurrenceDate}) => ({
        id: holiday.id, name: holiday.name, holiday_date: occurrenceDate,
      }))}
      leaves={leaves.data ?? []}
      today={today}
      clock={clock}
      hoursPerDay={hoursPerDay}
    />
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
