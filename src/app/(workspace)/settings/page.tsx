import type { Metadata } from "next";
import { connection } from "next/server";
import { Building2 } from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";
import { mergeHrmPreferences } from "@/lib/hrm/settings";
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

  let settings: {
    timezone?: string;
    hours_per_day?: number;
    leave_year_start_month?: number;
    preferences?: unknown;
  } | null = null;

  const fullQuery = await context.supabase
    .from("hrm_settings")
    .select("timezone,hours_per_day,leave_year_start_month,preferences")
    .eq("organization_id", context.organizationId)
    .maybeSingle();

  if (fullQuery.error) {
    const missingPrefsCol =
      fullQuery.error.code === "42703" ||
      fullQuery.error.code === "PGRST204" ||
      fullQuery.error.message.includes("preferences");

    if (missingPrefsCol) {
      const coreQuery = await context.supabase
        .from("hrm_settings")
        .select("timezone,hours_per_day,leave_year_start_month")
        .eq("organization_id", context.organizationId)
        .maybeSingle();

      if (coreQuery.error) {
        console.error("Could not load HRM settings:", coreQuery.error.message);
        return (
          <SettingsMessage
            title="Settings unavailable"
            message="Check the Supabase connection and authenticated HRM RLS policies."
          />
        );
      }
      settings = coreQuery.data;
    } else {
      console.error("Could not load HRM settings:", fullQuery.error.message);
      const missingTable = fullQuery.error.code === "42P01" || fullQuery.error.code === "PGRST205";
      return (
        <SettingsMessage
          title={missingTable ? "HRM database setup required" : "Settings unavailable"}
          message={
            missingTable
              ? "Apply the HRM foundation and authentication migrations to the isolated Supabase project."
              : "Check the Supabase connection and authenticated HRM RLS policies."
          }
        />
      );
    }
  } else {
    settings = fullQuery.data;
  }

  const preferences = mergeHrmPreferences(settings?.preferences);
  if (!preferences.user.display_name) {
    preferences.user.display_name = context.user.name;
  }

  return (
    <main className="mx-auto max-w-[1080px] space-y-5 px-5 py-7 sm:px-8 sm:py-9">
      <header>
        <p className="text-xs font-medium text-[#828795]">HRM / Settings</p>
        <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.04em] text-[#181b22]">Settings</h1>
        <p className="mt-1 text-sm text-[#7b808d]">
          Manage organization defaults, user preferences, attendance, tasks & performance, security, privacy, and notifications.
        </p>
      </header>

      <section className="rounded-xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#181b22]">
          <Building2 className="text-[#514ed5]" size={16} />
          <h2>SHL organization</h2>
        </div>
        <p className="mt-3 text-sm font-medium text-[#30333e]">{context.organizationName}</p>
        <p className="mt-1 text-xs text-[#858a97]">
          Organization-scoped workspace for employees, attendance, leaves, holidays, tasks, performance, and documents.
        </p>
      </section>

      <SettingsForm
        canManage={context.canManage}
        hoursPerDay={settings?.hours_per_day ?? 8}
        leaveYearStartMonth={settings?.leave_year_start_month ?? 1}
        preferences={preferences}
        timezone={settings?.timezone ?? "Asia/Kolkata"}
        timezones={[...timezones]}
        userEmail={context.user.email}
        userRole={context.user.role}
      />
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
