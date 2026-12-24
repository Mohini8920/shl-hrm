import type { Metadata } from "next";
import { connection } from "next/server";
import { Building2 } from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };
export const instant = false;

const timezones = ["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "Australia/Sydney"] as const;

export default async function SettingsPage() {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) {
    return <SettingsMessage title="HRM settings unavailable" message={context.error} />;
  }

  const { data: settings, error: settingsError } = await context.supabase
    .from("hrm_settings")
    .select("timezone,hours_per_day,leave_year_start_month")
    .eq("organization_id", context.organizationId)
    .maybeSingle();

  if (settingsError) {
    console.error("Could not load HRM settings:", settingsError.message);
    return (
      <SettingsMessage
        title={settingsError?.code === "42P01" || settingsError?.code === "PGRST205" ? "HRM database setup required" : "Settings unavailable"}
        message={settingsError?.code === "42P01" || settingsError?.code === "PGRST205" ? "Apply the HRM foundation and authentication migrations to the isolated Supabase project." : "Check the Supabase connection and authenticated HRM RLS policies."}
      />
    );
  }

  return (
    <main className="mx-auto max-w-[1080px] space-y-5 px-5 py-7 sm:px-8 sm:py-9">
      <header>
        <p className="text-xs font-medium text-[#828795]">HRM / Settings</p>
        <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.04em] text-[#181b22]">Settings</h1>
        <p className="mt-1 text-sm text-[#7b808d]">Organization-level HRM preferences.</p>
      </header>

      <section className="rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#181b22]">
          <Building2 className="text-[#514ed5]" size={16} />
          <h2>SHL organization</h2>
        </div>
        <p className="mt-3 text-sm font-medium text-[#30333e]">{context.organizationName}</p>
        <p className="mt-1 text-xs text-[#858a97]">
          Organization-scoped workspace for employees, attendance, leaves, holidays, and documents.
        </p>
      </section>

      <section className="rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
        <div className="border-b border-[#f0f1f4] pb-4">
          <h2 className="text-sm font-semibold text-[#181b22]">HRM preferences</h2>
          <p className="mt-1 text-xs text-[#7b808d]">
            Configure organization defaults used across Dashboard, Attendance, Leaves, and Holidays.
          </p>
        </div>
        <SettingsForm
          canManage={context.canManage}
          hoursPerDay={settings?.hours_per_day ?? 8}
          leaveYearStartMonth={settings?.leave_year_start_month ?? 1}
          timezones={[...timezones]}
          timezone={settings?.timezone ?? "Asia/Kolkata"}
        />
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
