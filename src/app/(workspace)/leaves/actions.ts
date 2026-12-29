"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHrmContext } from "@/lib/hrm/context";
import {
  calculateLeaveDays,
  getLeaveYearRange,
  LEAVE_TYPE_LABELS,
  LEAVE_TYPE_LIMITS,
} from "@/lib/hrm/leaves";

export type LeaveActionState = { error?: string; success?: string };

const MAX_DOC_BYTES = 10 * 1024 * 1024;
const ALLOWED_DOC_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const applyLeaveSchema = z.object({
  employee_id: z.string().uuid("Select an employee."),
  leave_type: z.enum(["personal", "sick", "annual", "unpaid"]),
  start_date: z.iso.date("Enter a valid start date."),
  end_date: z.iso.date("Enter a valid end date."),
  duration_type: z.enum(["full_day", "half_day"]),
  reason: z.string().trim().min(3, "Reason must be at least 3 characters.").max(2000),
});

function strVal(formData: FormData, key: string) {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "leave-document";
}

export async function applyLeaveAction(
  _previousState: LeaveActionState,
  formData: FormData,
): Promise<LeaveActionState> {
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };

  const parsed = applyLeaveSchema.safeParse({
    employee_id: strVal(formData, "employee_id"),
    leave_type: strVal(formData, "leave_type") || "personal",
    start_date: strVal(formData, "start_date"),
    end_date: strVal(formData, "end_date"),
    duration_type: strVal(formData, "duration_type") || "full_day",
    reason: strVal(formData, "reason"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check leave application details." };
  }

  const { employee_id, leave_type, start_date, end_date, duration_type, reason } = parsed.data;

  if (end_date < start_date) {
    return { error: "End date cannot be before start date." };
  }

  if (duration_type === "half_day" && start_date !== end_date) {
    return { error: "Half-day leave must have the same start and end date." };
  }

  const totalDays = calculateLeaveDays(start_date, end_date, duration_type);
  if (totalDays <= 0) {
    return { error: "Could not calculate valid leave days." };
  }

  // Verify employee belongs to organization & is active (and matches user if non-manager)
  const employeeQuery = context.supabase
    .from("employees")
    .select("id,profile_id,status")
    .eq("organization_id", context.organizationId)
    .eq("id", employee_id)
    .maybeSingle();

  const { data: employee, error: empError } = await employeeQuery;
  if (empError || !employee) {
    return { error: "Selected employee was not found in your organization." };
  }
  if (employee.status !== "active") {
    return { error: "Only active employees can apply for leave." };
  }
  if (!context.canManage && employee.profile_id !== context.user.id) {
    return { error: "You can only apply for leave for your own profile." };
  }

  // Check overlapping pending/approved leave requests
  const { data: overlaps, error: overlapError } = await context.supabase
    .from("leave_requests")
    .select("id,start_date,end_date,status")
    .eq("organization_id", context.organizationId)
    .eq("employee_id", employee_id)
    .in("status", ["pending", "approved"])
    .lte("start_date", end_date)
    .gte("end_date", start_date)
    .limit(1);

  if (overlapError) {
    return { error: "Could not verify overlapping leave dates." };
  }
  if (overlaps && overlaps.length > 0) {
    const existing = overlaps[0];
    return {
      error: `Overlapping ${existing.status} leave already exists (${existing.start_date} to ${existing.end_date}).`,
    };
  }

  // Check paid leave balance for the leave year
  const typeLimit = LEAVE_TYPE_LIMITS[leave_type];
  if (typeLimit !== null) {
    const { data: settings } = await context.supabase
      .from("hrm_settings")
      .select("leave_year_start_month")
      .eq("organization_id", context.organizationId)
      .maybeSingle();

    const leaveYear = getLeaveYearRange(
      settings?.leave_year_start_month ?? 1,
      new Date(`${start_date}T00:00:00Z`),
    );

    const { data: existingLeaves } = await context.supabase
      .from("leave_requests")
      .select("start_date,end_date,status")
      .eq("organization_id", context.organizationId)
      .eq("employee_id", employee_id)
      .eq("leave_type", leave_type)
      .in("status", ["approved", "pending"])
      .gte("start_date", leaveYear.start)
      .lte("start_date", leaveYear.end);

    const usedOrPending = (existingLeaves ?? []).reduce(
      (sum, row) => sum + calculateLeaveDays(row.start_date, row.end_date, "full_day"),
      0,
    );

    if (usedOrPending + totalDays > typeLimit) {
      const remaining = Math.max(0, typeLimit - usedOrPending);
      return {
        error: `Insufficient ${LEAVE_TYPE_LABELS[leave_type]} leave balance (${remaining} day${remaining === 1 ? "" : "s"} remaining of ${typeLimit}).`,
      };
    }
  }

  // Optional supporting document upload
  let documentUrl: string | null = null;
  let documentName: string | null = null;
  const file = formData.get("document");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_DOC_BYTES) {
      return { error: "Supporting document exceeds the 10 MB limit." };
    }
    if (!ALLOWED_DOC_TYPES.has(file.type)) {
      return { error: "Only PDF, PNG, JPG, or WEBP files are supported." };
    }

    const objectPath = `${context.organizationId}/leaves/${employee_id}/${Date.now()}-${sanitizeFileName(file.name)}`;
    const { error: uploadError } = await context.supabase.storage
      .from("hrm-documents")
      .upload(objectPath, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      return {
        error: `Document upload failed (${uploadError.message}). Submit without a file or ensure the hrm-documents storage bucket is configured.`,
      };
    }

    const { data: publicUrlData } = context.supabase.storage
      .from("hrm-documents")
      .getPublicUrl(objectPath);
    documentUrl = publicUrlData.publicUrl;
    documentName = file.name;
  }

  const fullPayload = {
    organization_id: context.organizationId,
    employee_id,
    leave_type,
    start_date,
    end_date,
    duration_type,
    total_days: totalDays,
    reason,
    status: "pending",
    document_url: documentUrl,
    document_name: documentName,
  };

  const insertResult = await context.supabase
    .from("leave_requests")
    .insert(fullPayload)
    .select("id")
    .maybeSingle();

  if (insertResult.error) {
    const missingExtendedCols =
      insertResult.error.code === "42703" ||
      insertResult.error.code === "PGRST204" ||
      insertResult.error.message.includes("duration_type") ||
      insertResult.error.message.includes("total_days");

    if (missingExtendedCols) {
      const coreResult = await context.supabase
        .from("leave_requests")
        .insert({
          organization_id: context.organizationId,
          employee_id,
          leave_type,
          start_date,
          end_date,
          reason,
          status: "pending",
        })
        .select("id")
        .maybeSingle();

      if (!coreResult.error && coreResult.data) {
        revalidatePath("/leaves");
        revalidatePath("/dashboard");
        return { success: "Leave request submitted." };
      }
    }

    console.error("Could not submit leave request:", insertResult.error.message);
    return { error: "Could not submit leave request. Check your permissions and dates." };
  }

  revalidatePath("/leaves");
  revalidatePath("/dashboard");
  return { success: "Leave request submitted." };
}

export async function reviewLeaveAction(
  _previousState: LeaveActionState,
  formData: FormData,
): Promise<LeaveActionState> {
  const parsed = z
    .object({
      leave_id: z.string().uuid("Invalid leave request ID."),
      decision: z.enum(["approved", "rejected"]),
      note: z.string().trim().max(1000),
    })
    .safeParse({
      leave_id: strVal(formData, "leave_id"),
      decision: strVal(formData, "decision"),
      note: strVal(formData, "note"),
    });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check review details." };
  }

  if (parsed.data.decision === "rejected" && !parsed.data.note) {
    return { error: "Please provide a rejection comment." };
  }

  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (!context.canManage) {
    return { error: "Only an authorized HR or Admin manager can review leave requests." };
  }

  const { error } = await context.supabase.rpc("review_hrm_leave_request", {
    target_leave_id: parsed.data.leave_id,
    decision: parsed.data.decision,
    manager_note: parsed.data.note || null,
  });

  if (error) {
    console.error("Could not review leave request:", error.message);
    return { error: error.message || "Leave request could not be updated." };
  }

  revalidatePath("/leaves");
  revalidatePath("/dashboard");
  return { success: `Leave request ${parsed.data.decision}.` };
}

export async function cancelLeaveAction(
  _previousState: LeaveActionState,
  formData: FormData,
): Promise<LeaveActionState> {
  const parsed = z
    .object({
      leave_id: z.string().uuid("Invalid leave request ID."),
    })
    .safeParse({
      leave_id: strVal(formData, "leave_id"),
    });

  if (!parsed.success) {
    return { error: "Invalid leave request identifier." };
  }

  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };

  const { error } = await context.supabase.rpc("cancel_hrm_leave_request", {
    target_leave_id: parsed.data.leave_id,
  });

  if (error) {
    console.error("Could not cancel leave request:", error.message);
    if (error.message.includes("cancel_hrm_leave_request")) {
      return {
        error: "Apply migration 20261229100000_extend_leave_management.sql to enable cancelling leave requests.",
      };
    }
    return { error: error.message || "Could not cancel leave request." };
  }

  revalidatePath("/leaves");
  revalidatePath("/dashboard");
  return { success: "Leave request cancelled." };
}
