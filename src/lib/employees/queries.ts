import type { SupabaseClient } from "@supabase/supabase-js";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  type EmployeeDepartmentOption,
  type EmployeeDesignationOption,
  type EmployeeRecord,
  type EmployeeStatus,
  type EmploymentType,
} from "./types";

export const BASE_EMPLOYEE_COLUMNS = [
  "id",
  "organization_id",
  "profile_id",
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
  "created_at",
  "updated_at",
].join(",");

export const EXTENDED_EMPLOYEE_COLUMNS = [
  BASE_EMPLOYEE_COLUMNS,
  "avatar_url",
  "address",
  "work_location",
  "notes",
].join(",");

export function isMissingEmployeeColumnError(
  code?: string | null,
  message?: string | null,
): boolean {
  if (code === "42703" || code === "PGRST204") return true;
  if (!message) return false;
  return (
    /column .* does not exist/i.test(message) ||
    /could not find the .* column/i.test(message)
  );
}

function asEmploymentType(value: unknown): EmploymentType {
  if (
    typeof value === "string" &&
    (EMPLOYMENT_TYPES as readonly string[]).includes(value)
  ) {
    return value as EmploymentType;
  }
  return "full_time";
}

function asEmployeeStatus(value: unknown): EmployeeStatus {
  if (
    typeof value === "string" &&
    (EMPLOYEE_STATUSES as readonly string[]).includes(value)
  ) {
    return value as EmployeeStatus;
  }
  return "active";
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeRawEmployeeRow(
  row: Record<string, unknown>,
  departmentMap: Map<string, string>,
  designationMap: Map<string, string>,
  managerMap: Map<string, { fullName: string; code: string }>,
  directReportsCountMap: Map<string, number>,
): EmployeeRecord {
  const id = String(row.id ?? "");
  const firstName = String(row.first_name ?? "").trim();
  const lastName = String(row.last_name ?? "").trim();
  const fullName = `${firstName} ${lastName}`.trim() || "Unnamed Employee";
  const departmentId = asNullableString(row.department_id);
  const designationId = asNullableString(row.designation_id);
  const managerId = asNullableString(row.manager_id);
  const managerInfo = managerId ? managerMap.get(managerId) : undefined;
  const rawHireDate = asNullableString(row.hire_date);
  const hireDate = rawHireDate ? rawHireDate.slice(0, 10) : null;

  return {
    id,
    organization_id: String(row.organization_id ?? ""),
    profile_id: asNullableString(row.profile_id),
    employee_code: String(row.employee_code ?? "").trim(),
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    email: asNullableString(row.email),
    phone: asNullableString(row.phone),
    department_id: departmentId,
    department_name: departmentId ? (departmentMap.get(departmentId) ?? null) : null,
    designation_id: designationId,
    designation_title: designationId
      ? (designationMap.get(designationId) ?? null)
      : null,
    manager_id: managerId,
    manager_name: managerInfo?.fullName ?? null,
    manager_code: managerInfo?.code ?? null,
    hire_date: hireDate,
    employment_type: asEmploymentType(row.employment_type),
    status: asEmployeeStatus(row.status),
    avatar_url: asNullableString(row.avatar_url),
    address: asNullableString(row.address),
    work_location: asNullableString(row.work_location),
    notes: asNullableString(row.notes),
    direct_reports_count: directReportsCountMap.get(id) ?? 0,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
  };
}

export type EmployeeDirectoryResult =
  | {
      ok: true;
      employees: EmployeeRecord[];
      departments: EmployeeDepartmentOption[];
      designations: EmployeeDesignationOption[];
      hasExtendedProfileColumns: boolean;
      timezone: string;
    }
  | {
      ok: false;
      title: string;
      message: string;
    };

export async function fetchEmployeeDirectoryData(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<EmployeeDirectoryResult> {
  let hasExtendedProfileColumns = true;

  const [extEmployeesRes, departmentsRes, designationsRes, settingsRes] =
    await Promise.all([
      supabase
        .from("employees")
        .select(EXTENDED_EMPLOYEE_COLUMNS)
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("departments")
        .select("id,name")
        .eq("organization_id", organizationId)
        .order("name"),
      supabase
        .from("designations")
        .select("id,title,department_id")
        .eq("organization_id", organizationId)
        .order("title"),
      supabase
        .from("hrm_settings")
        .select("timezone")
        .eq("organization_id", organizationId)
        .maybeSingle(),
    ]);

  let rawRows: Array<Record<string, unknown>> = [];

  if (!extEmployeesRes.error) {
    rawRows = (extEmployeesRes.data ?? []) as unknown as Array<
      Record<string, unknown>
    >;
  } else if (
    isMissingEmployeeColumnError(
      extEmployeesRes.error.code,
      extEmployeesRes.error.message,
    )
  ) {
    hasExtendedProfileColumns = false;
    const baseRes = await supabase
      .from("employees")
      .select(BASE_EMPLOYEE_COLUMNS)
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(500);

    if (baseRes.error) {
      const missingTables =
        baseRes.error.code === "42P01" || baseRes.error.code === "PGRST205";
      return {
        ok: false,
        title: missingTables
          ? "HRM database setup required"
          : "Could not load employee directory",
        message: missingTables
          ? "Apply the HRM foundation and public-access migrations to the existing Supabase project."
          : "Unable to read employee records. Please verify your Supabase connection and RLS policies.",
      };
    }
    rawRows = (baseRes.data ?? []) as unknown as Array<Record<string, unknown>>;
  } else {
    const missingTables =
      extEmployeesRes.error.code === "42P01" ||
      extEmployeesRes.error.code === "PGRST205";
    return {
      ok: false,
      title: missingTables
        ? "HRM database setup required"
        : "Could not load employee directory",
      message: missingTables
        ? "Apply the HRM foundation and public-access migrations to the existing Supabase project."
        : "Unable to read employee records. Please verify your Supabase connection and RLS policies.",
    };
  }

  if (departmentsRes.error || designationsRes.error) {
    console.error("Could not load employee reference tables:", {
      departments: departmentsRes.error?.message,
      designations: designationsRes.error?.message,
    });
    return {
      ok: false,
      title: "Related directory options unavailable",
      message:
        "Departments or designations could not be loaded. Check your Supabase connection and organization RLS policies.",
    };
  }

  const departments: EmployeeDepartmentOption[] = (
    departmentsRes.data ?? []
  ).map((d) => ({
    id: String(d.id),
    name: String(d.name),
  }));

  const designations: EmployeeDesignationOption[] = (
    designationsRes.data ?? []
  ).map((d) => ({
    id: String(d.id),
    title: String(d.title),
    department_id: d.department_id ? String(d.department_id) : null,
  }));

  const departmentMap = new Map(departments.map((d) => [d.id, d.name]));
  const designationMap = new Map(designations.map((d) => [d.id, d.title]));

  const managerMap = new Map<string, { fullName: string; code: string }>();
  const directReportsCountMap = new Map<string, number>();

  for (const row of rawRows) {
    const id = String(row.id ?? "");
    const first = String(row.first_name ?? "").trim();
    const last = String(row.last_name ?? "").trim();
    managerMap.set(id, {
      fullName: `${first} ${last}`.trim() || "Unnamed Employee",
      code: String(row.employee_code ?? "").trim(),
    });
    const mgrId = asNullableString(row.manager_id);
    if (mgrId) {
      directReportsCountMap.set(
        mgrId,
        (directReportsCountMap.get(mgrId) ?? 0) + 1,
      );
    }
  }

  const employees = rawRows.map((row) =>
    normalizeRawEmployeeRow(
      row,
      departmentMap,
      designationMap,
      managerMap,
      directReportsCountMap,
    ),
  );

  return {
    ok: true,
    employees,
    departments,
    designations,
    hasExtendedProfileColumns,
    timezone: settingsRes.data?.timezone ?? "Asia/Kolkata",
  };
}
