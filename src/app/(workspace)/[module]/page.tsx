import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { RecordManager } from "@/components/record-manager";
import { getHrmContext } from "@/lib/hrm/context";
import { isModuleKey, moduleDefinitions, type SelectOption } from "@/lib/hrm/modules";

export const instant = false;

export default function HrmModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-9">
          <div className="h-8 w-44 animate-pulse rounded-lg bg-[#e7e8ee]" />
          <div className="mt-6 h-56 animate-pulse rounded-xl bg-white" />
        </main>
      }
    >
      <HrmModuleContent params={params} />
    </Suspense>
  );
}

async function HrmModuleContent({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  await connection();
  const { module } = await params;
  if (!isModuleKey(module)) notFound();

  const context = await getHrmContext();
  if (!context.ok) {
    return <ModuleMessage title="HRM access unavailable" message={context.error} />;
  }

  const canManage = context.canManage;
  const definition = moduleDefinitions[module];
  const sortField = module === "holidays" ? "holiday_date" : module === "attendance" ? "work_date" : "created_at";
  const { data, error } = await context.supabase
    .from(definition.table)
    .select("*")
    .eq("organization_id", context.organizationId)
    .order(sortField, { ascending: module === "holidays" })
    .limit(100);

  if (error) {
    console.error(`Could not load HRM ${module}:`, error.message);
    const missingTables = error.code === "42P01" || error.code === "PGRST205";
    return (
      <ModuleMessage
        title={missingTables ? "HRM database setup required" : "Could not load HRM records"}
        message={missingTables ? "Apply the HRM foundation and authentication migrations to the isolated Supabase project." : "Check the authenticated HRM RLS policies and Supabase connection."}
      />
    );
  }

  const records = (data ?? []) as Array<Record<string, unknown> & { id: string }>;
  const options: Record<string, SelectOption[]> = {};
  const relatedErrors: string[] = [];

  if (canManage && module === "leaves") {
    const { data: employees, error } = await context.supabase
      .from("employees")
      .select("id,first_name,last_name,employee_code")
      .eq("organization_id", context.organizationId)
      .eq("status", "active")
      .order("last_name");
    if (error) relatedErrors.push(error.message);
    options.employees = (employees ?? []).map((item) => ({
      value: item.id,
      label: `${item.first_name} ${item.last_name} · ${item.employee_code}`,
    }));
  } else if (canManage) {
    const [departments, designations, employees] = await Promise.all([
      context.supabase.from("departments").select("id,name").eq("organization_id", context.organizationId).order("name"),
      context.supabase.from("designations").select("id,title").eq("organization_id", context.organizationId).order("title"),
      context.supabase.from("employees").select("id,first_name,last_name,employee_code").eq("organization_id", context.organizationId).order("last_name"),
    ]);
    for (const result of [departments, designations, employees]) {
      if (result.error) relatedErrors.push(result.error.message);
    }
    options.departments = (departments.data ?? []).map((item) => ({ value: item.id, label: item.name }));
    options.designations = (designations.data ?? []).map((item) => ({ value: item.id, label: item.title }));
    options.employees = (employees.data ?? []).map((item) => ({
      value: item.id,
      label: `${item.first_name} ${item.last_name} · ${item.employee_code}`,
    }));
  }

  let canRequestLeave = false;
  if (module === "leaves" && !canManage) {
    const { data: employee, error: employeeError } = await context.supabase
      .from("employees")
      .select("id,first_name,last_name,employee_code")
      .eq("organization_id", context.organizationId)
      .eq("profile_id", context.user.id)
      .maybeSingle();
    if (employeeError) {
      console.error("Could not load the signed-in employee record:", employeeError.message);
      return <ModuleMessage title="Leave request unavailable" message="Your employee profile could not be loaded." />;
    }
    if (employee) {
      options.employees = [{
        value: employee.id,
        label: `${employee.first_name} ${employee.last_name} · ${employee.employee_code}`,
      }];
      canRequestLeave = true;
    }
  }

  if (relatedErrors.length) {
    console.error("Could not load HRM form options:", relatedErrors);
    return <ModuleMessage title="Form options unavailable" message="Some related HRM records could not be loaded. Check the HRM migration and organization RLS policies." />;
  }

  if (module === "employees") {
    const deptNames = new Map((options.departments ?? []).map((item) => [item.value, item.label]));
    const desigNames = new Map((options.designations ?? []).map((item) => [item.value, item.label]));
    for (const record of records) {
      record.full_name = `${record.first_name ?? ""} ${record.last_name ?? ""}`.trim();
      record.department_name = deptNames.get(String(record.department_id ?? "")) ?? "";
      record.designation_title = desigNames.get(String(record.designation_id ?? "")) ?? "";
    }
  }

  if (module === "attendance" || module === "leaves") {
    const employeeIds = [...new Set(records.map((record) => record.employee_id).filter((id): id is string => typeof id === "string"))];
    if (employeeIds.length) {
      const { data: employees, error: employeeError } = await context.supabase
        .from("employees")
        .select("id,first_name,last_name")
        .eq("organization_id", context.organizationId)
        .in("id", employeeIds);
      if (employeeError) {
        console.error("Could not load HRM employee names:", employeeError.message);
        return <ModuleMessage title="Related employee data unavailable" message="HRM records loaded but their employee relationships could not be resolved." />;
      }
      const names = new Map((employees ?? []).map((employee) => [employee.id, `${employee.first_name} ${employee.last_name}`]));
      for (const record of records) record.employee_name = names.get(String(record.employee_id)) ?? "Employee";
    }
  }

  if (module === "designations") {
    const departmentIds = [...new Set(records.map((record) => record.department_id).filter((id): id is string => typeof id === "string"))];
    if (departmentIds.length) {
      const { data: departments, error: departmentError } = await context.supabase
        .from("departments")
        .select("id,name")
        .eq("organization_id", context.organizationId)
        .in("id", departmentIds);
      if (departmentError) {
        console.error("Could not load HRM designation departments:", departmentError.message);
        return <ModuleMessage title="Related department data unavailable" message="Designations loaded but their department relationships could not be resolved." />;
      }
      const names = new Map((departments ?? []).map((department) => [department.id, department.name]));
      for (const record of records) record.department_name = names.get(String(record.department_id)) ?? "—";
    }
  }

  return (
    <RecordManager
      canManage={canManage}
      definition={definition}
      module={module}
      options={options}
      records={records}
      canRequestLeave={canRequestLeave}
    />
  );
}

function ModuleMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0 text-amber-800" size={18} />
          <div>
            <h1 className="text-sm font-semibold text-amber-950">{title}</h1>
            <p className="mt-1 text-sm leading-6 text-amber-900">{message}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
