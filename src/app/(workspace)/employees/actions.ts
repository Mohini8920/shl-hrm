// "use server";

// import { revalidatePath } from "next/cache";
// import type { SupabaseClient } from "@supabase/supabase-js";
// import { getHrmContext } from "@/lib/hrm/context";
// import { getEmployeePermissions } from "@/lib/employees/permissions";
// import {
//   BASE_EMPLOYEE_COLUMNS,
//   EXTENDED_EMPLOYEE_COLUMNS,
//   isMissingEmployeeColumnError,
//   normalizeRawEmployeeRow,
// } from "@/lib/employees/queries";
// import {
//   createEmployeeSchema,
//   employeeIdSchema,
//   updateEmployeeSchema,
// } from "@/lib/employees/schema";
// import type {
//   EmployeeActionState,
//   EmployeeFormFieldName,
//   EmployeeRecord,
// } from "@/lib/employees/types";

// const VALID_FIELD_NAMES = new Set<EmployeeFormFieldName>([
//   "employee_code",
//   "first_name",
//   "last_name",
//   "email",
//   "phone",
//   "department_id",
//   "designation_id",
//   "manager_id",
//   "hire_date",
//   "employment_type",
//   "status",
//   "avatar_url",
//   "address",
//   "work_location",
//   "notes",
// ]);

// function readString(formData: FormData, key: string): string {
//   const entry = formData.get(key);
//   return typeof entry === "string" ? entry : "";
// }

// function collectZodFieldErrors(
//   issues: Array<{ path: PropertyKey[]; message: string }>,
// ): Partial<Record<EmployeeFormFieldName, string>> {
//   const fieldErrors: Partial<Record<EmployeeFormFieldName, string>> = {};
//   for (const issue of issues) {
//     const key = issue.path[0];
//     if (
//       typeof key === "string" &&
//       VALID_FIELD_NAMES.has(key as EmployeeFormFieldName)
//     ) {
//       const typedKey = key as EmployeeFormFieldName;
//       if (!fieldErrors[typedKey]) {
//         fieldErrors[typedKey] = issue.message;
//       }
//     }
//   }
//   return fieldErrors;
// }

// async function enrichSavedEmployee(
//   supabase: SupabaseClient,
//   organizationId: string,
//   row: Record<string, unknown>,
// ): Promise<EmployeeRecord> {
//   const employeeId = String(row.id ?? "");
//   const departmentId =
//     typeof row.department_id === "string" && row.department_id
//       ? row.department_id
//       : null;
//   const designationId =
//     typeof row.designation_id === "string" && row.designation_id
//       ? row.designation_id
//       : null;
//   const managerId =
//     typeof row.manager_id === "string" && row.manager_id
//       ? row.manager_id
//       : null;

//   const [deptRes, desigRes, mgrRes, reportsRes] = await Promise.all([
//     departmentId
//       ? supabase
//           .from("departments")
//           .select("id,name")
//           .eq("organization_id", organizationId)
//           .eq("id", departmentId)
//           .maybeSingle()
//       : Promise.resolve({ data: null }),
//     designationId
//       ? supabase
//           .from("designations")
//           .select("id,title")
//           .eq("organization_id", organizationId)
//           .eq("id", designationId)
//           .maybeSingle()
//       : Promise.resolve({ data: null }),
//     managerId
//       ? supabase
//           .from("employees")
//           .select("id,first_name,last_name,employee_code")
//           .eq("organization_id", organizationId)
//           .eq("id", managerId)
//           .maybeSingle()
//       : Promise.resolve({ data: null }),
//     supabase
//       .from("employees")
//       .select("id", { count: "exact", head: true })
//       .eq("organization_id", organizationId)
//       .eq("manager_id", employeeId),
//   ]);

//   const deptMap = new Map<string, string>();
//   if (deptRes.data?.id && deptRes.data?.name) {
//     deptMap.set(String(deptRes.data.id), String(deptRes.data.name));
//   }

//   const desigMap = new Map<string, string>();
//   if (desigRes.data?.id && desigRes.data?.title) {
//     desigMap.set(String(desigRes.data.id), String(desigRes.data.title));
//   }

//   const mgrMap = new Map<string, { fullName: string; code: string }>();
//   if (mgrRes.data?.id) {
//     mgrMap.set(String(mgrRes.data.id), {
//       fullName: `${mgrRes.data.first_name ?? ""} ${mgrRes.data.last_name ?? ""}`.trim(),
//       code: String(mgrRes.data.employee_code ?? ""),
//     });
//   }

//   const reportsMap = new Map<string, number>();
//   if (typeof reportsRes.count === "number") {
//     reportsMap.set(employeeId, reportsRes.count);
//   }

//   return normalizeRawEmployeeRow(row, deptMap, desigMap, mgrMap, reportsMap);
// }

// export async function saveEmployeeAction(
//   _previousState: EmployeeActionState,
//   formData: FormData,
// ): Promise<EmployeeActionState> {
//   const timestamp = Date.now();
//   const context = await getHrmContext();
//   if (!context.ok) {
//     return { error: context.error, timestamp };
//   }

//   const permissions = await getEmployeePermissions(
//     context.supabase,
//     context.organizationId,
//     context.canManage,
//   );
//   if (!permissions.canManage) {
//     return {
//       error: "Only authorized HR or Admin users can add or edit employees.",
//       timestamp,
//     };
//   }

//   const recordId = readString(formData, "record_id").trim();
//   const isEditing = recordId.length > 0;

//   if (isEditing && !employeeIdSchema.safeParse(recordId).success) {
//     return { error: "Invalid employee record identifier.", timestamp };
//   }

//   const rawShared = {
//     first_name: readString(formData, "first_name"),
//     last_name: readString(formData, "last_name"),
//     email: readString(formData, "email"),
//     phone: readString(formData, "phone"),
//     department_id: readString(formData, "department_id"),
//     designation_id: readString(formData, "designation_id"),
//     manager_id: readString(formData, "manager_id"),
//     hire_date: readString(formData, "hire_date"),
//     employment_type: readString(formData, "employment_type") || "full_time",
//     status: readString(formData, "status") || "active",
//     avatar_url: readString(formData, "avatar_url"),
//     address: readString(formData, "address"),
//     work_location: readString(formData, "work_location"),
//     notes: readString(formData, "notes"),
//   };

//   if (isEditing) {
//     // Defense-in-depth: Employee ID MUST NOT be editable on update.
//     const { data: existingRow, error: lookupError } = await context.supabase
//       .from("employees")
//       .select("id,employee_code")
//       .eq("organization_id", context.organizationId)
//       .eq("id", recordId)
//       .maybeSingle();

//     if (lookupError || !existingRow) {
//       return {
//         error: "Employee record could not be found in this organization.",
//         timestamp,
//       };
//     }

//     const submittedCode = readString(formData, "employee_code").trim();
//     if (
//       submittedCode.length > 0 &&
//       submittedCode !== String(existingRow.employee_code).trim()
//     ) {
//       return {
//         error: "Employee ID cannot be modified after an employee is created.",
//         fieldErrors: {
//           employee_code: "Employee ID is read-only and cannot be changed.",
//         },
//         timestamp,
//       };
//     }

//     const parsed = updateEmployeeSchema.safeParse(rawShared);
//     if (!parsed.success) {
//       const fieldErrors = collectZodFieldErrors(parsed.error.issues);
//       return {
//         error:
//           parsed.error.issues[0]?.message ??
//           "Please review the highlighted fields.",
//         fieldErrors,
//         timestamp,
//       };
//     }

//     if (parsed.data.manager_id && parsed.data.manager_id === recordId) {
//       return {
//         error: "An employee cannot be assigned as their own reporting manager.",
//         fieldErrors: {
//           manager_id: "Select a different reporting manager.",
//         },
//         timestamp,
//       };
//     }

//     if (parsed.data.email) {
//       const { data: emailMatches } = await context.supabase
//         .from("employees")
//         .select("id,email")
//         .eq("organization_id", context.organizationId)
//         .ilike("email", parsed.data.email);

//       const conflict = (emailMatches ?? []).find((row) => row.id !== recordId);
//       if (conflict) {
//         return {
//           error: `Another employee is already using "${parsed.data.email}".`,
//           fieldErrors: {
//             email: "This email address is already assigned to another employee.",
//           },
//           timestamp,
//         };
//       }
//     }

//     // Notice `employee_code` is intentionally omitted from the update payload.
//     const baseUpdatePayload = {
//       first_name: parsed.data.first_name,
//       last_name: parsed.data.last_name,
//       email: parsed.data.email || null,
//       phone: parsed.data.phone || null,
//       department_id: parsed.data.department_id || null,
//       designation_id: parsed.data.designation_id || null,
//       manager_id: parsed.data.manager_id || null,
//       hire_date: parsed.data.hire_date || null,
//       employment_type: parsed.data.employment_type,
//       status: parsed.data.status,
//     };

//     const includeExtended = readString(formData, "has_extended_profile") === "1";
//     const fullUpdatePayload = includeExtended
//       ? {
//           ...baseUpdatePayload,
//           avatar_url: parsed.data.avatar_url || null,
//           address: parsed.data.address || null,
//           work_location: parsed.data.work_location || null,
//           notes: parsed.data.notes || null,
//         }
//       : baseUpdatePayload;

//     let savedRow: Record<string, unknown> | null = null;
//     let saveError: { code?: string; message?: string } | null = null;

//     const firstAttempt = await context.supabase
//       .from("employees")
//       .update(fullUpdatePayload)
//       .eq("id", recordId)
//       .eq("organization_id", context.organizationId)
//       .select(includeExtended ? EXTENDED_EMPLOYEE_COLUMNS : BASE_EMPLOYEE_COLUMNS)
//       .maybeSingle();

//     if (!firstAttempt.error && firstAttempt.data) {
//       savedRow = firstAttempt.data as unknown as Record<string, unknown>;
//     } else if (
//       includeExtended &&
//       firstAttempt.error &&
//       isMissingEmployeeColumnError(
//         firstAttempt.error.code,
//         firstAttempt.error.message,
//       )
//     ) {
//       const fallbackAttempt = await context.supabase
//         .from("employees")
//         .update(baseUpdatePayload)
//         .eq("id", recordId)
//         .eq("organization_id", context.organizationId)
//         .select(BASE_EMPLOYEE_COLUMNS)
//         .maybeSingle();
//       if (!fallbackAttempt.error && fallbackAttempt.data) {
//         savedRow = fallbackAttempt.data as unknown as Record<string, unknown>;
//       } else {
//         saveError = fallbackAttempt.error;
//       }
//     } else {
//       saveError = firstAttempt.error;
//     }

//     if (!savedRow) {
//       console.error("Failed to update employee:", saveError?.message);
//       return {
//         error:
//           saveError?.code === "23503"
//             ? "Selected department, designation, or reporting manager is no longer valid."
//             : "Could not save employee changes. Please check your connection and try again.",
//         timestamp,
//       };
//     }

//     const enriched = await enrichSavedEmployee(
//       context.supabase,
//       context.organizationId,
//       savedRow,
//     );

//     revalidatePath("/employees");
//     revalidatePath("/dashboard");

//     return {
//       success: `Updated ${enriched.full_name} (${enriched.employee_code}).`,
//       savedEmployee: enriched,
//       timestamp,
//     };
//   }

//   // CREATE EMPLOYEE FLOW
//   const parsedCreate = createEmployeeSchema.safeParse({
//     employee_code: readString(formData, "employee_code"),
//     ...rawShared,
//   });

//   if (!parsedCreate.success) {
//     const fieldErrors = collectZodFieldErrors(parsedCreate.error.issues);
//     return {
//       error:
//         parsedCreate.error.issues[0]?.message ??
//         "Please review the highlighted fields.",
//       fieldErrors,
//       timestamp,
//     };
//   }

//   const normalizedCode = parsedCreate.data.employee_code.trim().toUpperCase();
//   const [{ data: codeMatches }, emailMatchesResult] = await Promise.all([
//     context.supabase
//       .from("employees")
//       .select("id,employee_code")
//       .eq("organization_id", context.organizationId)
//       .ilike("employee_code", normalizedCode),
//     parsedCreate.data.email
//       ? context.supabase
//           .from("employees")
//           .select("id,email")
//           .eq("organization_id", context.organizationId)
//           .ilike("email", parsedCreate.data.email)
//       : Promise.resolve({ data: [] as Array<{ id: string }> }),
//   ]);

//   if ((codeMatches ?? []).length > 0) {
//     return {
//       error: `Employee ID "${normalizedCode}" is already in use.`,
//       fieldErrors: {
//         employee_code: "This Employee ID already exists. Choose a unique ID.",
//       },
//       timestamp,
//     };
//   }

//   if ((emailMatchesResult.data ?? []).length > 0) {
//     return {
//       error: `Email "${parsedCreate.data.email}" is already assigned to another employee.`,
//       fieldErrors: {
//         email: "This email address is already in use.",
//       },
//       timestamp,
//     };
//   }

//   const baseInsertPayload = {
//     organization_id: context.organizationId,
//     employee_code: normalizedCode,
//     first_name: parsedCreate.data.first_name,
//     last_name: parsedCreate.data.last_name,
//     email: parsedCreate.data.email || null,
//     phone: parsedCreate.data.phone || null,
//     department_id: parsedCreate.data.department_id || null,
//     designation_id: parsedCreate.data.designation_id || null,
//     manager_id: parsedCreate.data.manager_id || null,
//     hire_date: parsedCreate.data.hire_date || null,
//     employment_type: parsedCreate.data.employment_type,
//     status: parsedCreate.data.status,
//   };

//   const includeExtended = readString(formData, "has_extended_profile") === "1";
//   const fullInsertPayload = includeExtended
//     ? {
//         ...baseInsertPayload,
//         avatar_url: parsedCreate.data.avatar_url || null,
//         address: parsedCreate.data.address || null,
//         work_location: parsedCreate.data.work_location || null,
//         notes: parsedCreate.data.notes || null,
//       }
//     : baseInsertPayload;

//   let createdRow: Record<string, unknown> | null = null;
//   let createError: { code?: string; message?: string } | null = null;

//   const firstInsert = await context.supabase
//     .from("employees")
//     .insert(fullInsertPayload)
//     .select(includeExtended ? EXTENDED_EMPLOYEE_COLUMNS : BASE_EMPLOYEE_COLUMNS)
//     .maybeSingle();

//   if (!firstInsert.error && firstInsert.data) {
//     createdRow = firstInsert.data as unknown as Record<string, unknown>;
//   } else if (
//     includeExtended &&
//     firstInsert.error &&
//     isMissingEmployeeColumnError(
//       firstInsert.error.code,
//       firstInsert.error.message,
//     )
//   ) {
//     const fallbackInsert = await context.supabase
//       .from("employees")
//       .insert(baseInsertPayload)
//       .select(BASE_EMPLOYEE_COLUMNS)
//       .maybeSingle();
//     if (!fallbackInsert.error && fallbackInsert.data) {
//       createdRow = fallbackInsert.data as unknown as Record<string, unknown>;
//     } else {
//       createError = fallbackInsert.error;
//     }
//   } else {
//     createError = firstInsert.error;
//   }

//   if (!createdRow) {
//     console.error("Failed to create employee:", createError?.message);
//     if (createError?.code === "23505") {
//       return {
//         error: `Employee ID "${normalizedCode}" already exists.`,
//         fieldErrors: {
//           employee_code: "This Employee ID is already taken.",
//         },
//         timestamp,
//       };
//     }
//     return {
//       error:
//         createError?.code === "23503"
//           ? "Selected department, designation, or reporting manager is invalid."
//           : "Could not add employee. Please check the required fields and try again.",
//       timestamp,
//     };
//   }

//   const enriched = await enrichSavedEmployee(
//     context.supabase,
//     context.organizationId,
//     createdRow,
//   );

//   revalidatePath("/employees");
//   revalidatePath("/dashboard");

//   return {
//     success: `Added ${enriched.full_name} (${enriched.employee_code}).`,
//     savedEmployee: enriched,
//     timestamp,
//   };
// }

// export async function deleteEmployeeAction(
//   _previousState: EmployeeActionState,
//   formData: FormData,
// ): Promise<EmployeeActionState> {
//   const timestamp = Date.now();
//   const context = await getHrmContext();
//   if (!context.ok) {
//     return { error: context.error, timestamp };
//   }

//   const permissions = await getEmployeePermissions(
//     context.supabase,
//     context.organizationId,
//     context.canManage,
//   );
//   if (!permissions.canManage) {
//     return {
//       error: "Only authorized HR or Admin users can delete employee records.",
//       timestamp,
//     };
//   }

//   const recordId = readString(formData, "record_id").trim();
//   if (!employeeIdSchema.safeParse(recordId).success) {
//     return { error: "Invalid employee record identifier.", timestamp };
//   }

//   const { data: deleted, error } = await context.supabase
//     .from("employees")
//     .delete()
//     .eq("id", recordId)
//     .eq("organization_id", context.organizationId)
//     .select("id,first_name,last_name,employee_code")
//     .maybeSingle();

//   if (error || !deleted) {
//     console.error("Failed to delete employee:", error?.message);
//     if (error?.code === "23503") {
//       return {
//         error:
//           "This employee cannot be deleted because they have linked attendance logs, leave requests, or direct reports. Set their status to Inactive or Terminated instead.",
//         timestamp,
//       };
//     }
//     return {
//       error: "Could not delete employee record. Please try again.",
//       timestamp,
//     };
//   }

//   revalidatePath("/employees");
//   revalidatePath("/dashboard");

//   const fullName = `${deleted.first_name ?? ""} ${deleted.last_name ?? ""}`.trim();
//   return {
//     success: `Deleted ${fullName || "employee"} (${deleted.employee_code}).`,
//     deletedId: String(deleted.id),
//     timestamp,
//   };
// }























"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseAdmin, type SupabaseClient } from "@supabase/supabase-js";
import { getHrmContext } from "@/lib/hrm/context";
import { getEmployeePermissions } from "@/lib/employees/permissions";
import {
  BASE_EMPLOYEE_COLUMNS,
  EXTENDED_EMPLOYEE_COLUMNS,
  isMissingEmployeeColumnError,
  normalizeRawEmployeeRow,
} from "@/lib/employees/queries";
import {
  createEmployeeSchema,
  employeeIdSchema,
  updateEmployeeSchema,
} from "@/lib/employees/schema";
import {
  buildEmployeeLoginEmail,
  generateRandomPassword,
} from "@/lib/hrm/employee-credentials";
import type {
  EmployeeActionState,
  EmployeeFormFieldName,
  EmployeeRecord,
} from "@/lib/employees/types";

const VALID_FIELD_NAMES = new Set<EmployeeFormFieldName>([
  "employee_code",
  "first_name",
  "last_name",
  "email",
  "phone",
  "department_id",
  "designation_id",
  "manager_id",
  "hire_date",
  "employment_type",
  "status",
  "avatar_url",
  "address",
  "work_location",
  "notes",
]);

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !serviceKey) return null;

  return createSupabaseAdmin(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function readString(formData: FormData, key: string): string {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}

function collectZodFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>,
): Partial<Record<EmployeeFormFieldName, string>> {
  const fieldErrors: Partial<Record<EmployeeFormFieldName, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (
      typeof key === "string" &&
      VALID_FIELD_NAMES.has(key as EmployeeFormFieldName)
    ) {
      const typedKey = key as EmployeeFormFieldName;
      if (!fieldErrors[typedKey]) {
        fieldErrors[typedKey] = issue.message;
      }
    }
  }
  return fieldErrors;
}

async function enrichSavedEmployee(
  supabase: SupabaseClient,
  organizationId: string,
  row: Record<string, unknown>,
): Promise<EmployeeRecord> {
  const employeeId = String(row.id ?? "");
  const departmentId =
    typeof row.department_id === "string" && row.department_id
      ? row.department_id
      : null;
  const designationId =
    typeof row.designation_id === "string" && row.designation_id
      ? row.designation_id
      : null;
  const managerId =
    typeof row.manager_id === "string" && row.manager_id
      ? row.manager_id
      : null;

  const [deptRes, desigRes, mgrRes, reportsRes] = await Promise.all([
    departmentId
      ? supabase
          .from("departments")
          .select("id,name")
          .eq("organization_id", organizationId)
          .eq("id", departmentId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    designationId
      ? supabase
          .from("designations")
          .select("id,title")
          .eq("organization_id", organizationId)
          .eq("id", designationId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    managerId
      ? supabase
          .from("employees")
          .select("id,first_name,last_name,employee_code")
          .eq("organization_id", organizationId)
          .eq("id", managerId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("employees")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("manager_id", employeeId),
  ]);

  const deptMap = new Map<string, string>();
  if (deptRes.data?.id && deptRes.data?.name) {
    deptMap.set(String(deptRes.data.id), String(deptRes.data.name));
  }

  const desigMap = new Map<string, string>();
  if (desigRes.data?.id && desigRes.data?.title) {
    desigMap.set(String(desigRes.data.id), String(desigRes.data.title));
  }

  const mgrMap = new Map<string, { fullName: string; code: string }>();
  if (mgrRes.data?.id) {
    mgrMap.set(String(mgrRes.data.id), {
      fullName: `${mgrRes.data.first_name ?? ""} ${mgrRes.data.last_name ?? ""}`.trim(),
      code: String(mgrRes.data.employee_code ?? ""),
    });
  }

  const reportsMap = new Map<string, number>();
  if (typeof reportsRes.count === "number") {
    reportsMap.set(employeeId, reportsRes.count);
  }

  return normalizeRawEmployeeRow(row, deptMap, desigMap, mgrMap, reportsMap);
}

export async function saveEmployeeAction(
  _previousState: EmployeeActionState,
  formData: FormData,
): Promise<EmployeeActionState> {
  const timestamp = Date.now();
  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const permissions = await getEmployeePermissions(
    context.supabase,
    context.organizationId,
    context.canManage,
  );
  if (!permissions.canManage) {
    return {
      error: "Only authorized HR or Admin users can add or edit employees.",
      timestamp,
    };
  }

  const recordId = readString(formData, "record_id").trim();
  const isEditing = recordId.length > 0;

  if (isEditing && !employeeIdSchema.safeParse(recordId).success) {
    return { error: "Invalid employee record identifier.", timestamp };
  }

  const rawShared = {
    first_name: readString(formData, "first_name"),
    last_name: readString(formData, "last_name"),
    email: readString(formData, "email"),
    phone: readString(formData, "phone"),
    department_id: readString(formData, "department_id"),
    designation_id: readString(formData, "designation_id"),
    manager_id: readString(formData, "manager_id"),
    hire_date: readString(formData, "hire_date"),
    employment_type: readString(formData, "employment_type") || "full_time",
    status: readString(formData, "status") || "active",
    avatar_url: readString(formData, "avatar_url"),
    address: readString(formData, "address"),
    work_location: readString(formData, "work_location"),
    notes: readString(formData, "notes"),
  };

  if (isEditing) {
    // Defense-in-depth: Employee ID MUST NOT be editable on update.
    const { data: existingRow, error: lookupError } = await context.supabase
      .from("employees")
      .select("id,employee_code")
      .eq("organization_id", context.organizationId)
      .eq("id", recordId)
      .maybeSingle();

    if (lookupError || !existingRow) {
      return {
        error: "Employee record could not be found in this organization.",
        timestamp,
      };
    }

    const submittedCode = readString(formData, "employee_code").trim();
    if (
      submittedCode.length > 0 &&
      submittedCode !== String(existingRow.employee_code).trim()
    ) {
      return {
        error: "Employee ID cannot be modified after an employee is created.",
        fieldErrors: {
          employee_code: "Employee ID is read-only and cannot be changed.",
        },
        timestamp,
      };
    }

    const parsed = updateEmployeeSchema.safeParse(rawShared);
    if (!parsed.success) {
      const fieldErrors = collectZodFieldErrors(parsed.error.issues);
      return {
        error:
          parsed.error.issues[0]?.message ??
          "Please review the highlighted fields.",
        fieldErrors,
        timestamp,
      };
    }

    if (parsed.data.manager_id && parsed.data.manager_id === recordId) {
      return {
        error: "An employee cannot be assigned as their own reporting manager.",
        fieldErrors: {
          manager_id: "Select a different reporting manager.",
        },
        timestamp,
      };
    }

    if (parsed.data.email) {
      const { data: emailMatches } = await context.supabase
        .from("employees")
        .select("id,email")
        .eq("organization_id", context.organizationId)
        .ilike("email", parsed.data.email);

      const conflict = (emailMatches ?? []).find((row) => row.id !== recordId);
      if (conflict) {
        return {
          error: `Another employee is already using "${parsed.data.email}".`,
          fieldErrors: {
            email: "This email address is already assigned to another employee.",
          },
          timestamp,
        };
      }
    }

    const baseUpdatePayload = {
      first_name: parsed.data.first_name,
      last_name: parsed.data.last_name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      department_id: parsed.data.department_id || null,
      designation_id: parsed.data.designation_id || null,
      manager_id: parsed.data.manager_id || null,
      hire_date: parsed.data.hire_date || null,
      employment_type: parsed.data.employment_type,
      status: parsed.data.status,
    };

    const includeExtended = readString(formData, "has_extended_profile") === "1";
    const fullUpdatePayload = includeExtended
      ? {
          ...baseUpdatePayload,
          avatar_url: parsed.data.avatar_url || null,
          address: parsed.data.address || null,
          work_location: parsed.data.work_location || null,
          notes: parsed.data.notes || null,
        }
      : baseUpdatePayload;

    let savedRow: Record<string, unknown> | null = null;
    let saveError: { code?: string; message?: string } | null = null;

    const firstAttempt = await context.supabase
      .from("employees")
      .update(fullUpdatePayload)
      .eq("id", recordId)
      .eq("organization_id", context.organizationId)
      .select(includeExtended ? EXTENDED_EMPLOYEE_COLUMNS : BASE_EMPLOYEE_COLUMNS)
      .maybeSingle();

    if (!firstAttempt.error && firstAttempt.data) {
      savedRow = firstAttempt.data as unknown as Record<string, unknown>;
    } else if (
      includeExtended &&
      firstAttempt.error &&
      isMissingEmployeeColumnError(
        firstAttempt.error.code,
        firstAttempt.error.message,
      )
    ) {
      const fallbackAttempt = await context.supabase
        .from("employees")
        .update(baseUpdatePayload)
        .eq("id", recordId)
        .eq("organization_id", context.organizationId)
        .select(BASE_EMPLOYEE_COLUMNS)
        .maybeSingle();
      if (!fallbackAttempt.error && fallbackAttempt.data) {
        savedRow = fallbackAttempt.data as unknown as Record<string, unknown>;
      } else {
        saveError = fallbackAttempt.error;
      }
    } else {
      saveError = firstAttempt.error;
    }

    if (!savedRow) {
      console.error("Failed to update employee:", saveError?.message);
      return {
        error:
          saveError?.code === "23503"
            ? "Selected department, designation, or reporting manager is no longer valid."
            : "Could not save employee changes. Please check your connection and try again.",
        timestamp,
      };
    }

    const enriched = await enrichSavedEmployee(
      context.supabase,
      context.organizationId,
      savedRow,
    );

    revalidatePath("/employees");
    revalidatePath("/dashboard");
    revalidatePath("/admin/dashboard");
    revalidatePath("/hr/dashboard");

    return {
      success: `Updated ${enriched.full_name} (${enriched.employee_code}).`,
      savedEmployee: enriched,
      timestamp,
    };
  }

  // CREATE EMPLOYEE FLOW
  const parsedCreate = createEmployeeSchema.safeParse({
    employee_code: readString(formData, "employee_code"),
    ...rawShared,
  });

  if (!parsedCreate.success) {
    const fieldErrors = collectZodFieldErrors(parsedCreate.error.issues);
    return {
      error:
        parsedCreate.error.issues[0]?.message ??
        "Please review the highlighted fields.",
      fieldErrors,
      timestamp,
    };
  }

  const adminClient = getAdminClient();
  if (!adminClient) {
    return {
      error:
        "Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL in .env.local.",
      timestamp,
    };
  }

  const normalizedCode = parsedCreate.data.employee_code.trim().toUpperCase();
  const baseLoginEmail = buildEmployeeLoginEmail(
    parsedCreate.data.first_name,
    parsedCreate.data.last_name,
    parsedCreate.data.employment_type,
  );
  const generatedPassword = generateRandomPassword(14);
  const fullName = `${parsedCreate.data.first_name} ${parsedCreate.data.last_name}`.trim();

  // Check duplicate Employee ID first
  const { data: codeMatches } = await context.supabase
    .from("employees")
    .select("id,employee_code")
    .eq("organization_id", context.organizationId)
    .ilike("employee_code", normalizedCode);

  if ((codeMatches ?? []).length > 0) {
    return {
      error: `Employee ID "${normalizedCode}" is already in use.`,
      fieldErrors: {
        employee_code: "This Employee ID already exists. Choose a unique ID.",
      },
      timestamp,
    };
  }

  // 1. Create Supabase Auth login (retry with numeric suffix on collision)
  let loginEmail = baseLoginEmail;
  let authUserId: string | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidateEmail =
      attempt === 0
        ? baseLoginEmail
        : baseLoginEmail.replace("@", `${attempt + 1}@`);

    const { data, error } = await adminClient.auth.admin.createUser({
      email: candidateEmail,
      password: generatedPassword,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: "employee",
        employment_type: parsedCreate.data.employment_type,
        organization_id: context.organizationId,
      },
    });

    if (!error && data.user) {
      loginEmail = candidateEmail;
      authUserId = data.user.id;
      break;
    }

    const isDuplicate =
      error?.message?.toLowerCase().includes("already") ||
      error?.code === "email_exists";
    if (!isDuplicate) {
      return {
        error: error?.message ?? "Could not create employee login account.",
        timestamp,
      };
    }
  }

  if (!authUserId) {
    return {
      error: "Could not generate a unique login email for this employee.",
      timestamp,
    };
  }

  // 2. Insert employee record using the generated loginEmail
  const baseInsertPayload = {
    organization_id: context.organizationId,
    employee_code: normalizedCode,
    first_name: parsedCreate.data.first_name,
    last_name: parsedCreate.data.last_name,
    email: loginEmail,
    phone: parsedCreate.data.phone || null,
    department_id: parsedCreate.data.department_id || null,
    designation_id: parsedCreate.data.designation_id || null,
    manager_id: parsedCreate.data.manager_id || null,
    hire_date: parsedCreate.data.hire_date || null,
    employment_type: parsedCreate.data.employment_type,
    status: parsedCreate.data.status,
  };

  const includeExtended = readString(formData, "has_extended_profile") === "1";
  const fullInsertPayload = includeExtended
    ? {
        ...baseInsertPayload,
        avatar_url: parsedCreate.data.avatar_url || null,
        address: parsedCreate.data.address || null,
        work_location: parsedCreate.data.work_location || null,
        notes: parsedCreate.data.notes || null,
      }
    : baseInsertPayload;

  let createdRow: Record<string, unknown> | null = null;
  let createError: { code?: string; message?: string } | null = null;

  // Try inserting with auth_user_id first; fall back cleanly if column isn't migrated yet
  const withAuthAttempt = await context.supabase
    .from("employees")
    .insert({ ...fullInsertPayload, auth_user_id: authUserId })
    .select(includeExtended ? EXTENDED_EMPLOYEE_COLUMNS : BASE_EMPLOYEE_COLUMNS)
    .maybeSingle();

  if (!withAuthAttempt.error && withAuthAttempt.data) {
    createdRow = withAuthAttempt.data as unknown as Record<string, unknown>;
  } else if (
    withAuthAttempt.error &&
    isMissingEmployeeColumnError(
      withAuthAttempt.error.code,
      withAuthAttempt.error.message,
    )
  ) {
    const fallbackInsert = await context.supabase
      .from("employees")
      .insert(includeExtended ? fullInsertPayload : baseInsertPayload)
      .select(includeExtended ? EXTENDED_EMPLOYEE_COLUMNS : BASE_EMPLOYEE_COLUMNS)
      .maybeSingle();

    if (!fallbackInsert.error && fallbackInsert.data) {
      createdRow = fallbackInsert.data as unknown as Record<string, unknown>;
    } else if (
      includeExtended &&
      fallbackInsert.error &&
      isMissingEmployeeColumnError(
        fallbackInsert.error.code,
        fallbackInsert.error.message,
      )
    ) {
      const baseFallback = await context.supabase
        .from("employees")
        .insert(baseInsertPayload)
        .select(BASE_EMPLOYEE_COLUMNS)
        .maybeSingle();
      if (!baseFallback.error && baseFallback.data) {
        createdRow = baseFallback.data as unknown as Record<string, unknown>;
      } else {
        createError = baseFallback.error;
      }
    } else {
      createError = fallbackInsert.error;
    }
  } else {
    createError = withAuthAttempt.error;
  }

  if (!createdRow) {
    // Roll back Auth user so no orphaned login remains
    await adminClient.auth.admin.deleteUser(authUserId);
    console.error("Failed to create employee:", createError?.message);
    if (createError?.code === "23505") {
      return {
        error: `Employee ID "${normalizedCode}" already exists.`,
        fieldErrors: {
          employee_code: "This Employee ID is already taken.",
        },
        timestamp,
      };
    }
    return {
      error:
        createError?.code === "23503"
          ? "Selected department, designation, or reporting manager is invalid."
          : "Could not add employee. Please check the required fields and try again.",
      timestamp,
    };
  }

  const enriched = await enrichSavedEmployee(
    context.supabase,
    context.organizationId,
    createdRow,
  );

  revalidatePath("/employees");
  revalidatePath("/dashboard");
  revalidatePath("/admin/dashboard");
  revalidatePath("/hr/dashboard");

  return {
    success: `Added ${enriched.full_name} (${enriched.employee_code}).`,
    savedEmployee: enriched,
    credentials: {
      email: loginEmail,
      password: generatedPassword,
    },
    timestamp,
  };
}

export async function deleteEmployeeAction(
  _previousState: EmployeeActionState,
  formData: FormData,
): Promise<EmployeeActionState> {
  const timestamp = Date.now();
  const context = await getHrmContext();
  if (!context.ok) {
    return { error: context.error, timestamp };
  }

  const permissions = await getEmployeePermissions(
    context.supabase,
    context.organizationId,
    context.canManage,
  );
  if (!permissions.canManage) {
    return {
      error: "Only authorized HR or Admin users can delete employee records.",
      timestamp,
    };
  }

  const recordId = readString(formData, "record_id").trim();
  if (!employeeIdSchema.safeParse(recordId).success) {
    return { error: "Invalid employee record identifier.", timestamp };
  }

  const { data: deleted, error } = await context.supabase
    .from("employees")
    .delete()
    .eq("id", recordId)
    .eq("organization_id", context.organizationId)
    .select("id,first_name,last_name,employee_code")
    .maybeSingle();

  if (error || !deleted) {
    console.error("Failed to delete employee:", error?.message);
    if (error?.code === "23503") {
      return {
        error:
          "This employee cannot be deleted because they have linked attendance logs, leave requests, or direct reports. Set their status to Inactive or Terminated instead.",
        timestamp,
      };
    }
    return {
      error: "Could not delete employee record. Please try again.",
      timestamp,
    };
  }

  revalidatePath("/employees");
  revalidatePath("/dashboard");
  revalidatePath("/admin/dashboard");
  revalidatePath("/hr/dashboard");

  const fullName = `${deleted.first_name ?? ""} ${deleted.last_name ?? ""}`.trim();
  return {
    success: `Deleted ${fullName || "employee"} (${deleted.employee_code}).`,
    deletedId: String(deleted.id),
    timestamp,
  };
}