"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHrmContext } from "@/lib/hrm/context";
import type { HrmPreferencesPayload } from "@/lib/hrm/settings";

export type SettingsState = { error?: string; success?: string };

const timeRegex = /^\d{2}:\d{2}$/;

const settingsSchema = z.object({
  timezone: z.enum(["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "Australia/Sydney"]),
  hours_per_day: z.coerce.number().min(1).max(24),
  leave_year_start_month: z.coerce.number().int().min(1).max(12),
});

const preferencesSchema = z.object({
  user: z.object({
    display_name: z.string().trim().max(120),
    date_format: z.enum(["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"]),
    compact_sidebar: z.boolean(),
  }),
  attendance: z.object({
    workweek: z.enum(["mon_fri", "mon_sat"]),
    shift_start: z.string().regex(timeRegex),
    shift_end: z.string().regex(timeRegex),
    late_grace_minutes: z.coerce.number().int().min(0).max(180),
    allow_self_checkin: z.boolean(),
  }),
  task_performance: z.object({
    default_task_priority: z.enum(["low", "medium", "high"]),
    review_cycle: z.enum(["monthly", "quarterly", "annual"]),
    allow_self_review: z.boolean(),
    overdue_task_reminders: z.boolean(),
  }),
  security: z.object({
    session_timeout_minutes: z.coerce.number().int().min(15).max(1440),
    require_strong_passwords: z.boolean(),
    audit_login_activity: z.boolean(),
  }),
  privacy: z.object({
    contact_visibility: z.enum(["admin_hr", "managers", "all_staff"]),
    document_access: z.enum(["admin_hr", "managers"]),
    mask_sensitive_ids: z.boolean(),
  }),
  notifications: z.object({
    leave_requests: z.boolean(),
    attendance_alerts: z.boolean(),
    task_assignments: z.boolean(),
    performance_reviews: z.boolean(),
    document_expiry_alerts: z.boolean(),
    digest_frequency: z.enum(["instant", "daily", "weekly"]),
  }),
});

function boolVal(formData: FormData, key: string) {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

function strVal(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" ? value : fallback;
}

export async function saveHrmSettings(
  _previousState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const parsedCore = settingsSchema.safeParse({
    timezone: formData.get("timezone"),
    hours_per_day: formData.get("hours_per_day"),
    leave_year_start_month: formData.get("leave_year_start_month"),
  });
  if (!parsedCore.success) return { error: "Check the organization preference values." };

  const parsedPrefs = preferencesSchema.safeParse({
    user: {
      display_name: strVal(formData, "user_display_name"),
      date_format: strVal(formData, "user_date_format", "DD/MM/YYYY"),
      compact_sidebar: boolVal(formData, "user_compact_sidebar"),
    },
    attendance: {
      workweek: strVal(formData, "attendance_workweek", "mon_fri"),
      shift_start: strVal(formData, "attendance_shift_start", "09:30"),
      shift_end: strVal(formData, "attendance_shift_end", "18:30"),
      late_grace_minutes: strVal(formData, "attendance_late_grace_minutes", "15"),
      allow_self_checkin: boolVal(formData, "attendance_allow_self_checkin"),
    },
    task_performance: {
      default_task_priority: strVal(formData, "tp_default_priority", "medium"),
      review_cycle: strVal(formData, "tp_review_cycle", "quarterly"),
      allow_self_review: boolVal(formData, "tp_allow_self_review"),
      overdue_task_reminders: boolVal(formData, "tp_overdue_task_reminders"),
    },
    security: {
      session_timeout_minutes: strVal(formData, "security_session_timeout", "480"),
      require_strong_passwords: boolVal(formData, "security_require_strong_passwords"),
      audit_login_activity: boolVal(formData, "security_audit_login_activity"),
    },
    privacy: {
      contact_visibility: strVal(formData, "privacy_contact_visibility", "admin_hr"),
      document_access: strVal(formData, "privacy_document_access", "admin_hr"),
      mask_sensitive_ids: boolVal(formData, "privacy_mask_sensitive_ids"),
    },
    notifications: {
      leave_requests: boolVal(formData, "notif_leave_requests"),
      attendance_alerts: boolVal(formData, "notif_attendance_alerts"),
      task_assignments: boolVal(formData, "notif_task_assignments"),
      performance_reviews: boolVal(formData, "notif_performance_reviews"),
      document_expiry_alerts: boolVal(formData, "notif_document_expiry_alerts"),
      digest_frequency: strVal(formData, "notif_digest_frequency", "daily"),
    },
  });

  if (!parsedPrefs.success) {
    return { error: parsedPrefs.error.issues[0]?.message ?? "Check the settings values." };
  }

  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (!context.canManage) {
    return { error: "Only an HRM manager or admin can update settings." };
  }

  const preferences: HrmPreferencesPayload = parsedPrefs.data;

  const { error } = await context.supabase.from("hrm_settings").upsert(
    {
      organization_id: context.organizationId,
      ...parsedCore.data,
      preferences,
    },
    { onConflict: "organization_id" },
  );

  if (error) {
    const missingPreferencesColumn =
      error.code === "42703" || error.code === "PGRST204" || error.message.includes("preferences");
    if (missingPreferencesColumn) {
      const fallback = await context.supabase.from("hrm_settings").upsert(
        {
          organization_id: context.organizationId,
          ...parsedCore.data,
        },
        { onConflict: "organization_id" },
      );
      if (!fallback.error) {
        revalidatePath("/settings");
        revalidatePath("/dashboard");
        revalidatePath("/holidays");
        return {
          success:
            "Core organization settings saved. Apply migration 20261225100000_extend_hrm_settings_sections.sql to persist extended sections.",
        };
      }
    }
    console.error("Could not save HRM settings:", error.message);
    return { error: "Settings were not saved. Check the HRM migration and permissions." };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/holidays");
  revalidatePath("/attendance");
  revalidatePath("/tasks");
  revalidatePath("/performance");
  return { success: "All HRM settings saved." };
}
