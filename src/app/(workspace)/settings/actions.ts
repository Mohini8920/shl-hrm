"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHrmContext } from "@/lib/hrm/context";

export type SettingsState = { error?: string; success?: string };

const settingsSchema = z.object({
  timezone: z.enum(["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "Australia/Sydney"]),
  hours_per_day: z.coerce.number().min(1).max(24),
  leave_year_start_month: z.coerce.number().int().min(1).max(12),
});

export async function saveHrmSettings(
  _previousState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const parsed = settingsSchema.safeParse({
    timezone: formData.get("timezone"),
    hours_per_day: formData.get("hours_per_day"),
    leave_year_start_month: formData.get("leave_year_start_month"),
  });
  if (!parsed.success) return { error: "Check the HRM settings values." };

  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (context.profile.role !== "admin" && context.profile.role !== "manager") {
    return { error: "Only HRM managers and admins can update these settings." };
  }

  const { error } = await context.supabase.from("hrm_settings").upsert(
    {
      organization_id: context.organizationId,
      ...parsed.data,
      updated_by: context.user.id,
    },
    { onConflict: "organization_id" },
  );
  if (error) {
    console.error("Could not save HRM settings:", error.message);
    return { error: "Settings were not saved. Check the HRM migration and permissions." };
  }

  revalidatePath("/settings");
  return { success: "HRM settings saved." };
}
