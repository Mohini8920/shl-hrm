import { notFound } from "next/navigation";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { RecordManager } from "@/components/record-manager";
import { getHrmContext } from "@/lib/hrm/context";
import { isModuleKey, moduleDefinitions, type SelectOption } from "@/lib/hrm/modules";

export const instant = false;

export default async function HrmModulePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ employee?: string; status?: string; date?: string }>;
}) {
  const { module } = await params;
  if (!isModuleKey(module)) notFound();

  const context = await getHrmContext();
  if (!context.ok) {
    return <ModuleMessage title="HRM access unavailable" message={context.error} />;
  }

  const canManage = context.canManage;
  const definition = moduleDefinitions[module];
  const sortField = module === "holidays" ? "holiday_date" : module === "attendance" ? "work_date" : "created_at";
  const filters = await searchParams;
  const employeeId = canManage && module === "employees" ? z.uuid().safeParse(filters.employee).data : undefined;
  const status = module === "leaves" && filters.status === "pending" ? "pending"
    : module === "employees" && filters.status === "active" ? "active" : "";
  const date = module === "attendance" ? z.iso.date().safeParse(filters.date).data : undefined;
  const settings = await context.supabase.from("hrm_settings")
    .select("timezone,leave_year_start_month").eq("organization_id", context.organizationId).maybeSingle();
  if (settings.error) return <ModuleMessage title="Settings unavailable" message="Could not load the organization calendar." />;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: settings.data?.timezone ?? "Asia/Kolkata",
  }).format(new Date());

  // Load complete sets for the directory and leave totals. Attendance uses the latest 100
  // unless a dashboard link requested a specific work date.
  const complete = module === "employees" || module === "leaves" || !!date;
  const batch = complete ? 500 : 100;
  const records: Array<Record<string, unknown> & { id: string }> = [];
  const columns = module === "employees"
    ? "id,employee_code,first_name,last_name,email,phone,department_id,designation_id,hire_date,employment_type,status,manager_id,created_at,updated_at"
    : "*";
  let total = 0;
  do {
    const query = context.supabase.from(definition.table).select(columns, { count: "exact" })
      .eq("organization_id", context.organizationId);
    if (date) query.eq("work_date", date);
    const { data, count, error } = await query.order(sortField, { ascending: module === "holidays" })
      .order("id").range(records.length, records.length + batch - 1);
    if (error) {
      console.error(`Could not load HRM ${module}:`, error.message);
      return <ModuleMessage title="Could not load HRM records" message="Check the Supabase connection and access policies." />;
    }
    total = count ?? 0;
    if (!data?.length) break;
    records.push(...(data as unknown as typeof records));
  } while (complete && records.length < total);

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
      context.supabase.from("employees").select("id,first_name,last_name,employee_code,status").eq("organization_id", context.organizationId).order("last_name"),
    ]);
    for (const result of [departments, designations, employees]) {
      if (result.error) relatedErrors.push(result.error.message);
    }
    options.departments = (departments.data ?? []).map((item) => ({ value: item.id, label: item.name }));
    options.designations = (designations.data ?? []).map((item) => ({ value: item.id, label: item.title }));
    options.employees = (employees.data ?? []).filter((item) => module !== "attendance" || item.status === "active").map((item) => ({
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
    for (const record of records) {
      record.full_name = `${record.first_name ?? ""} ${record.last_name ?? ""}`.trim();
    }
  }

  if (module === "attendance" || module === "leaves") {
    const ids = [...new Set(records.map((record) => record.employee_id).filter((id): id is string => typeof id === "string"))];
    for (let offset = 0; offset < ids.length; offset += 100) {
      const employeeIds = ids.slice(offset, offset + 100);
      const { data: employees, error: employeeError } = await context.supabase
        .from("employees")
        .select("id,first_name,last_name,employee_code")
        .eq("organization_id", context.organizationId)
        .in("id", employeeIds);
      if (employeeError) {
        console.error("Could not load HRM employee names:", employeeError.message);
        return <ModuleMessage title="Related employee data unavailable" message="HRM records loaded but their employee relationships could not be resolved." />;
      }
      const names = new Map((employees ?? []).map((employee) => [employee.id, employee]));
      for (const record of records) {
        const match = names.get(String(record.employee_id));
        if (match) {
          record.employee_name = `${match.first_name} ${match.last_name}`.trim();
          record.employee_code = match.employee_code;
        }
      }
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
      key={[module, employeeId, status, date].join("-")}
      canManage={canManage}
      definition={definition}
      module={module}
      options={options}
      records={records}
      total={total}
      canRequestLeave={canRequestLeave}
      employeeId={employeeId}
      initialStatus={status}
      date={date}
      today={today}
      startMonth={settings.data?.leave_year_start_month ?? 1}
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
