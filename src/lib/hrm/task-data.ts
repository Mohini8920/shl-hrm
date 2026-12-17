
import { getHrmContext } from "./context";

import type {
  DatabaseTask,
  ManagedTask,
  TaskEmployee,
  TaskWorkspaceData,
} from "./task-data-types";

export async function getTaskWorkspaceData():
  Promise<TaskWorkspaceData> {

  // 1. Verify database mode is enabled

  if (process.env.HRM_TASKS_LIVE_ENABLED !== "true") {
    return {
      ok: false,
      error: "Task database mode is disabled.",
    };
  }

  // 2. Get organization context

  const context = await getHrmContext();

  if (!context.ok) {
    return {
      ok: false,
      error: context.error,
    };
  }

  // 3. Verify authenticated user

  const { data: authData, error: authError } =
    await context.supabase.auth.getUser();

  if (authError || !authData.user) {
    return {
      ok: false,
      error: "Please sign in to access tasks.",
    };
  }

  // 4. Verify organization membership

  const { data: isMember, error: memberError } =
    await context.supabase.rpc("is_hrm_member", {
      target_organization_id: context.organizationId,
    });

  if (memberError || isMember !== true) {
    return {
      ok: false,
      error: "Organization access is required.",
    };
  }

  // 5. Verify manager permissions

  const { data: canManage, error: permissionError } =
    await context.supabase.rpc("can_manage_hrm", {
      target_organization_id: context.organizationId,
    });

  if (permissionError || canManage !== true) {
    return {
      ok: false,
      error: "Manager or admin access is required.",
    };
  }

  // 6. Fetch organization tasks

  const { data: taskRows, error: taskError } =
    await context.supabase
      .from("tasks")
      .select(`
        id,
        organization_id,
        employee_id,
        title,
        description,
        priority,
        status,
        progress,
        start_date,
        due_date,
        completed_at,
        created_by,
        created_at,
        updated_at
      `)
      .eq("organization_id", context.organizationId)
      .order("created_at", { ascending: false });

  if (taskError) {
    console.error(
      "Task fetching failed:",
      taskError.message
    );

    return {
      ok: false,
      error: "Unable to load tasks.",
    };
  }

  // 7. Fetch organization employees

  const {
    data: employeeRows,
    error: employeeError,
  } = await context.supabase
    .from("employees")
    .select(`
      id,
      employee_code,
      first_name,
      last_name,
      status
    `)
    .eq("organization_id", context.organizationId)
    .order("first_name", { ascending: true });

  if (employeeError) {
    console.error(
      "Employee fetching failed:",
      employeeError.message
    );

    return {
      ok: false,
      error: "Unable to load employees.",
    };
  }

  // 8. Prepare employee information

  const employeeMap = new Map<string, string>();

  const employees: TaskEmployee[] = [];

  for (const employee of employeeRows ?? []) {

    const fullName =
      `${employee.first_name} ${employee.last_name}`.trim();

    employeeMap.set(employee.id, fullName);

    if (employee.status === "active") {
      employees.push({
        id: employee.id,
        employeeCode: employee.employee_code,
        fullName,
      });
    }
  }

  // 9. Convert database records into frontend tasks

  const tasks: ManagedTask[] = (
    (taskRows ?? []) as DatabaseTask[]
  ).map((task) => ({
    id: task.id,
    employeeId: task.employee_id,
    assignedTo:
      employeeMap.get(task.employee_id) ??
      "Unknown employee",
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status,
    progress: task.progress,
    startDate: task.start_date,
    dueDate: task.due_date,
    completedAt: task.completed_at,
    createdAt: task.created_at,
    updatedAt: task.updated_at,
  }));

  return {
    ok: true,
    tasks,
    employees,
    canManage: true,
  };
}
