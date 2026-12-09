import type { Metadata } from "next";
import { connection } from "next/server";
import { getHrmContext } from "@/lib/hrm/context";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

const timezones = ["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "Australia/Sydney"] as const;

export default async function SettingsPage() {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) {
    return <SettingsMessage title="HRM settings unavailable" message={context.error} />;
  }

  const { data: organization, error: organizationError } = await context.supabase
    .from("organizations")
    .select("name")
    .eq("id", context.organizationId)
    .maybeSingle();
  const { data: settings, error: settingsError } = await context.supabase
    .from("hrm_settings")
    .select("timezone,hours_per_day,leave_year_start_month")
    .eq("organization_id", context.organizationId)
    .maybeSingle();

  if (organizationError || settingsError) {
    console.error("Could not load HRM settings:", organizationError?.message ?? settingsError?.message);
    return (
      <SettingsMessage
        title={settingsError?.code === "42P01" || settingsError?.code === "PGRST205" ? "HRM database setup required" : "Settings unavailable"}
        message={settingsError?.code === "42P01" || settingsError?.code === "PGRST205" ? "Apply the HRM foundation migration to the existing SHL Supabase project." : "Check the Supabase connection and organization-level RLS policies."}
      />
    );
  }
  if (!organization) {
    return <SettingsMessage title="Organization unavailable" message="The organization connected to your SHL profile could not be loaded." />;
  }

  const canManage = context.profile.role === "admin" || context.profile.role === "manager";
  return (
    <main className="mx-auto max-w-[1080px] px-5 py-7 sm:px-8 sm:py-9">
      <p className="text-xs font-medium text-[#828795]">HRM / Settings</p>
      <header className="mt-2">
        <h1 className="text-[26px] font-semibold tracking-[-0.04em]">Settings</h1>
        <p className="mt-1 text-sm text-[#7b808d]">Organization-level HRM preferences.</p>
      </header>
      <section className="mt-6 rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
        <h2 className="text-sm font-semibold">SHL organization</h2>
        <p className="mt-2 text-sm text-[#747a87]">{organization.name}</p>
        <p className="mt-1 text-xs capitalize text-[#858a97]">Your shared account role: {context.profile.role}</p>
      </section>
      <section className="mt-5 rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
        <h2 className="text-sm font-semibold">HRM preferences</h2>
        {canManage ? (
          <SettingsForm
            hoursPerDay={settings?.hours_per_day ?? 8}
            leaveYearStartMonth={settings?.leave_year_start_month ?? 1}
            timezones={[...timezones]}
            timezone={settings?.timezone ?? "Asia/Kolkata"}
          />
        ) : (
          <p className="mt-3 text-sm text-[#747a87]">Ask an organization manager to change HRM preferences.</p>
        )}
      </section>
    </main>
  );
}

function SettingsMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h1 className="text-sm font-semibold text-amber-950">{title}</h1>
        <p className="mt-1 text-sm leading-6 text-amber-900">{message}</p>
      </section>
    </main>
  );
}
