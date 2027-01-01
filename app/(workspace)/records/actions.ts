"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHrmContext } from "@/lib/hrm/context";
import { isModuleKey } from "@/lib/hrm/modules";

export type HrmActionState = { error?: string; success?: string };

const optionalEmail = z.union([z.literal(""), z.string().trim().email().max(254)]);
const optionalDate = z.union([z.literal(""), z.iso.date()]);
const employeeSchema = z.object({
  employee_code: z.string().trim().min(1).max(40),
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().min(1).max(100),
  email: optionalEmail,
  phone: z.string().trim().max(40),
  department_id: z.string().uuid().or(z.literal("")),
  designation_id: z.string().uuid().or(z.literal("")),
  hire_date: optionalDate,
  employment_type: z.enum(["full_time", "part_time", "contract", "intern"]),
  status: z.enum(["active", "inactive", "on_leave", "terminated"]),
});
const departmentSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
});
const designationSchema = z.object({
  title: z.string().trim().min(1).max(120),
  department_id: z.string().uuid().or(z.literal("")),
  description: z.string().trim().max(2000),
});

const attendanceSchema = z.object({
  employee_id: z.string().uuid(),
  work_date: z.iso.date(),
  check_in: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  check_out: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  status: z.enum(["present", "absent", "late", "half_day", "leave"]),
  notes: z.string().trim().max(2000),
}).superRefine((data, ctx) => {
  if (data.check_in && data.check_out && data.check_out < data.check_in) {
    ctx.addIssue({
      code: "custom",
      path: ["check_out"],
      message: "Check-out time cannot be earlier than check-in time.",
    });
  }

  if (
    (data.status === "absent" || data.status === "leave") &&
    (data.check_in || data.check_out)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["status"],
      message: "Absent or leave records cannot have check-in or check-out times.",
    });
  }
});
const leaveSchema = z.object({
  employee_id: z.string().uuid(),
  leave_type: z.enum(["annual", "sick", "personal", "unpaid", "other"]),
  start_date: z.iso.date(),
  end_date: z.iso.date(),
  reason: z.string().trim().min(1).max(2000),
});
const holidaySchema = z.object({
  name: z.string().trim().min(1).max(160),
  holiday_date: z.iso.date(),
  description: z.string().trim().max(2000),
});

function value(formData: FormData, key: string) {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}

function payloadFor(module: string, formData: FormData) {
  const fields: Record<string, string> = {};
  const fieldNames: Record<string, string[]> = {
    employees: ["employee_code", "first_name", "last_name", "email", "phone", "department_id", "designation_id", "hire_date", "employment_type", "status"],
    departments: ["name", "description"],
    designations: ["title", "department_id", "description"],
    attendance: ["employee_id", "work_date", "check_in", "check_out", "status", "notes"],
    leaves: ["employee_id", "leave_type", "start_date", "end_date", "reason"],
    holidays: ["name", "holiday_date", "description"],
  };
  for (const name of fieldNames[module] ?? []) fields[name] = value(formData, name);
  return fields;
}

export async function recordAttendanceNow(
  _previousState: HrmActionState,
  formData: FormData,
): Promise<HrmActionState> {
  const parsed = z.object({
    employee_id: z.string().uuid(),
    direction: z.enum(["check_in", "check_out"]),
  }).safeParse({ employee_id: value(formData, "employee_id"), direction: value(formData, "direction") });
  if (!parsed.success) return { error: "Select an employee and an attendance action." };

  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (!context.canManage) return { error: "Only HR or an administrator can record attendance." };

  const [employee, settings] = await Promise.all([
    context.supabase.from("employees").select("id").eq("organization_id", context.organizationId).eq("id", parsed.data.employee_id).eq("status", "active").maybeSingle(),
    context.supabase.from("hrm_settings").select("timezone").eq("organization_id", context.organizationId).maybeSingle(),
  ]);
  if (employee.error || settings.error) return { error: "Could not verify the employee or organization timezone." };
  if (!employee.data) return { error: "Select an active employee in your organization." };

  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: settings.data?.timezone ?? "Asia/Kolkata",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
  } catch {
    return { error: "The organization timezone is invalid. Check HRM settings." };
  }
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  const year = part("year"), month = part("month"), day = part("day"), hour = part("hour"), minute = part("minute");
  if (!year || !month || !day || !hour || !minute) return { error: "Could not determine the organization’s current time." };
  const workDate = `${year}-${month}-${day}`;
  const time = `${hour}:${minute}`;

  if (parsed.data.direction === "check_in") {
    const { error } = await context.supabase.from("attendance").insert({
      organization_id: context.organizationId,
      employee_id: employee.data.id,
      work_date: workDate,
      check_in: time,
      status: "present",
    });
    if (error?.code === "23505") return { error: "An attendance record already exists for this employee today. Review it below." };
    if (error) return { error: "Check-in could not be recorded. Please check access and try again." };
  } else {
    const { data, error } = await context.supabase.from("attendance")
      .update({ check_out: time })
      .eq("organization_id", context.organizationId)
      .eq("employee_id", employee.data.id)
      .eq("work_date", workDate)
      .not("check_in", "is", null)
      .is("check_out", null)
      .in("status", ["present", "late", "half_day"])
      .lte("check_in", time)
      .select("id").maybeSingle();
    if (error) return { error: "Check-out could not be recorded. Please check access and try again." };
    if (!data) return { error: "No eligible open check-in was found for this employee today. Review the record below." };
  }
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  return { success: `${parsed.data.direction === "check_in" ? "Check-in" : "Check-out"} recorded at ${time} for ${workDate} in the organization timezone.` };
}

export async function saveHrmRecord(
  _previousState: HrmActionState,
  formData: FormData,
): Promise<HrmActionState> {
  const moduleKey = value(formData, "module");
  if (!isModuleKey(moduleKey)) return { error: "Unknown HRM module." };
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (!context.canManage) {
    return { error: "Only an HRM manager or admin can modify this record." };
  }

  const recordId = value(formData, "record_id");
  if (recordId && !z.string().uuid().safeParse(recordId).success) {
    return { error: "Invalid record identifier." };
  }
  if (moduleKey === "leaves" && recordId) {
    return { error: "Leave requests cannot be edited after submission." };
  }

  const fields = payloadFor(moduleKey, formData);
  let data: Record<string, unknown>;

  switch (moduleKey) {
    case "employees": {
      const parsed = employeeSchema.safeParse(fields);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check employee details." };
      data = {
        ...parsed.data,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        department_id: parsed.data.department_id || null,
        designation_id: parsed.data.designation_id || null,
        hire_date: parsed.data.hire_date || null,
      };
      break;
    }
    case "departments": {
      const parsed = departmentSchema.safeParse(fields);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check department details." };
      data = { ...parsed.data, description: parsed.data.description || null };
      break;
    }
    case "designations": {
      const parsed = designationSchema.safeParse(fields);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check designation details." };
      data = {
        ...parsed.data,
        department_id: parsed.data.department_id || null,
        description: parsed.data.description || null,
      };
      break;
    }
    case "attendance": {
      const parsed = attendanceSchema.safeParse(fields);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check attendance details." };
      data = {
        ...parsed.data,
        check_in: parsed.data.check_in || null,
        check_out: parsed.data.check_out || null,
        notes: parsed.data.notes || null,
      };
      break;
    }
    case "leaves": {
      const parsed = leaveSchema.safeParse(fields);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check leave request details." };
      if (parsed.data.end_date < parsed.data.start_date) {
        return { error: "Leave end date cannot be before its start date." };
      }
      const { data: employee, error: employeeError } = await context.supabase
        .from("employees")
        .select("id")
        .eq("organization_id", context.organizationId)
        .eq("id", parsed.data.employee_id)
        .eq("status", "active")
        .maybeSingle();
      if (employeeError) {
        console.error("Could not verify leave employee:", employeeError.message);
        return { error: "Could not verify the selected employee." };
      }
      if (!employee) {
        return { error: "Select an active employee from your organization." };
      }
      data = {
        ...parsed.data,
        employee_id: employee.id,
      };
      break;
    }
    case "holidays": {
      const parsed = holidaySchema.safeParse(fields);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check holiday details." };
      data = { ...parsed.data, description: parsed.data.description || null };
      break;
    }
  }

  const table = {
    employees: "employees",
    departments: "departments",
    designations: "designations",
    attendance: "attendance",
    leaves: "leave_requests",
    holidays: "holidays",
  }[moduleKey];
  const payload = {
    ...data,
    organization_id: context.organizationId,
  };

  const result = recordId
    ? await context.supabase
        .from(table)
        .update(payload)
        .eq("id", recordId)
        .eq("organization_id", context.organizationId)
        .select("id")
        .maybeSingle()
    : await context.supabase.from(table).insert(payload).select("id").maybeSingle();

  
if (result.error || !result.data) {
  console.error(`Could not save HRM ${moduleKey}:`, result.error?.message);

  if (moduleKey === "attendance" && result.error?.code === "23505") {
    return {
      error: "Attendance for this employee on this date already exists. Please edit the existing record instead.",
    };
  }

  return {
    error: `Could not save ${moduleKey}. Check your access and required fields.`,
  };
}


  revalidatePath(`/${moduleKey}`);
  revalidatePath("/dashboard");
  return { success: recordId ? "Changes saved." : "Record created." };
}

export async function deleteHrmRecord(
  _previousState: HrmActionState,
  formData: FormData,
): Promise<HrmActionState> {
  const moduleKey = value(formData, "module");
  const recordId = value(formData, "record_id");
  if (!isModuleKey(moduleKey) || moduleKey === "leaves") {
    return { error: "This record cannot be deleted here." };
  }
  if (!z.string().uuid().safeParse(recordId).success) {
    return { error: "Invalid record identifier." };
  }
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (!context.canManage) {
    return { error: "Only an HRM manager or admin can delete this record." };
  }

  const table = {
    employees: "employees",
    departments: "departments",
    designations: "designations",
    attendance: "attendance",
    leaves: "leave_requests",
    holidays: "holidays",
  }[moduleKey];
  const { data, error } = await context.supabase
    .from(table)
    .delete()
    .eq("id", recordId)
    .eq("organization_id", context.organizationId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error(`Could not delete HRM ${moduleKey}:`, error?.message);
    return { error: "Record was not deleted. It may be referenced by other HRM records." };
  }
  revalidatePath(`/${moduleKey}`);
  revalidatePath("/dashboard");
  return { success: "Record deleted." };
}

export async function reviewHrmLeave(
  _previousState: HrmActionState,
  formData: FormData,
): Promise<HrmActionState> {
  const parsed = z.object({
    leave_id: z.string().uuid(),
    decision: z.enum(["approved", "rejected"]),
    note: z.string().trim().max(1000),
  }).safeParse({
    leave_id: value(formData, "leave_id"),
    decision: value(formData, "decision"),
    note: value(formData, "note"),
  });
  if (!parsed.success) return { error: "Check the leave review details." };
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };
  if (!context.canManage) {
    return { error: "Only an HRM manager or admin can review leave requests." };
  }

  const { error } = await context.supabase.rpc("review_hrm_leave_request", {
    target_leave_id: parsed.data.leave_id,
    decision: parsed.data.decision,
    manager_note: parsed.data.note || null,
  });
  if (error) {
    console.error("Could not review HRM leave:", error.message);
    return { error: "Leave request was not updated. It may already be reviewed." };
  }
  revalidatePath("/leaves");
  revalidatePath("/dashboard");
  return { success: `Leave request ${parsed.data.decision}.` };
}
