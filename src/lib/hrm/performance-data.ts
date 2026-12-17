import { getHrmContext } from "./context";
import type {
  DatabasePerformanceEmployee,
  DatabasePerformanceReview,
  DatabasePerformanceTask,
  PerformanceReviewWithPermissions,
  PerformanceWorkspaceData,
} from "./performance-data-types";
import type {
  PerformanceEmployee,
  PerformanceReview,
} from "./performance-types";
import type { Task } from "./task-types";

function safeReviewerName(
  reviewerId: string,
  userId: string
): string {
  if (reviewerId === userId) return "Current Manager";
  return `Manager (${reviewerId.slice(0, 8)})`;
}

export async function getPerformanceWorkspaceData():
  Promise<PerformanceWorkspaceData> {

  if (process.env.HRM_PERFORMANCE_LIVE_ENABLED !== "true") {
    return {
      ok: false,
      error: "Performance database mode is disabled.",
    };
  }

  const context = await getHrmContext();
  if (!context.ok) return { ok: false, error: context.error };

  const { data: authData, error: authError } =
    await context.supabase.auth.getUser();

  if (authError || !authData.user) {
    return {
      ok: false,
      error: "Please sign in to access performance data.",
    };
  }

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

  const [
    employeeResult,
    departmentResult,
    designationResult,
    taskResult,
    reviewResult,
  ] = await Promise.all([
    context.supabase
      .from("employees")
      .select(`
        id,
        organization_id,
        employee_code,
        first_name,
        last_name,
        department_id,
        designation_id,
        status
      `)
      .eq("organization_id", context.organizationId)
      .order("first_name", { ascending: true }),
    context.supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", context.organizationId),
    context.supabase
      .from("designations")
      .select("id, title")
      .eq("organization_id", context.organizationId),
    context.supabase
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
        created_at,
        updated_at
      `)
      .eq("organization_id", context.organizationId)
      .order("created_at", { ascending: false }),
    context.supabase
      .from("performance_reviews")
      .select(`
        id,
        organization_id,
        employee_id,
        reviewer_id,
        period_start,
        period_end,
        quality_of_work,
        productivity,
        communication,
        teamwork,
        reliability,
        overall_rating,
        strengths,
        improvements,
        feedback,
        goals,
        status,
        finalized_at,
        created_at,
        updated_at
      `)
      .eq("organization_id", context.organizationId)
      .order("period_end", { ascending: false }),
  ]);

  if (employeeResult.error) {
    console.error("Employee loading failed:", employeeResult.error.message);
    return { ok: false, error: "Unable to load employees." };
  }
  if (departmentResult.error) {
    console.error("Department loading failed:", departmentResult.error.message);
    return { ok: false, error: "Unable to load departments." };
  }
  if (designationResult.error) {
    console.error("Designation loading failed:", designationResult.error.message);
    return { ok: false, error: "Unable to load designations." };
  }
  if (taskResult.error) {
    console.error("Task loading failed:", taskResult.error.message);
    return { ok: false, error: "Unable to load task metrics." };
  }
  if (reviewResult.error) {
    console.error("Review loading failed:", reviewResult.error.message);
    return { ok: false, error: "Unable to load performance reviews." };
  }

  const departmentMap = new Map(
    (departmentResult.data ?? []).map((item) => [item.id, item.name])
  );
  const designationMap = new Map(
    (designationResult.data ?? []).map((item) => [item.id, item.title])
  );

  const employeeRows =
    (employeeResult.data ?? []) as DatabasePerformanceEmployee[];

  const employees: PerformanceEmployee[] = employeeRows.map((employee) => ({
    id: employee.id,
    employeeCode: employee.employee_code,
    fullName: `${employee.first_name} ${employee.last_name}`.trim(),
    department:
      employee.department_id
        ? departmentMap.get(employee.department_id) ?? "Unassigned"
        : "Unassigned",
    designation:
      employee.designation_id
        ? designationMap.get(employee.designation_id) ?? "Unassigned"
        : "Unassigned",
    status: employee.status,
  }));

  const activeEmployeeIds = employees
    .filter((employee) => employee.status === "active")
    .map((employee) => employee.id);

  const tasks: Task[] = (
    (taskResult.data ?? []) as DatabasePerformanceTask[]
  ).map((task) => ({
    id: task.id,
    employeeId: task.employee_id,
    title: task.title,
    description: task.description,
    assignedTo:
      employees.find((employee) => employee.id === task.employee_id)?.fullName ??
      "Unknown employee",
    priority: task.priority,
    status: task.status,
    progress: task.progress,
    startDate: task.start_date,
    dueDate: task.due_date,
    completedAt: task.completed_at,
    createdAt: task.created_at,
    updatedAt: task.updated_at,
  }));

  const employeeNameMap = new Map(
    employees.map((employee) => [employee.id, employee.fullName])
  );

  const reviews: PerformanceReviewWithPermissions[] = (
    (reviewResult.data ?? []) as DatabasePerformanceReview[]
  ).map((review) => {
    const mapped: PerformanceReview = {
      id: review.id,
      employeeId: review.employee_id,
      employeeName:
        employeeNameMap.get(review.employee_id) ?? "Unknown employee",
      reviewerName: safeReviewerName(
        review.reviewer_id,
        authData.user.id
      ),
      periodStart: review.period_start,
      periodEnd: review.period_end,
      ratings: {
        qualityOfWork: review.quality_of_work,
        productivity: review.productivity,
        communication: review.communication,
        teamwork: review.teamwork,
        reliability: review.reliability,
      },
      overallRating: Number(review.overall_rating),
      strengths: review.strengths,
      improvements: review.improvements,
      feedback: review.feedback,
      goals: review.goals,
      status: review.status,
      createdAt: review.created_at,
      updatedAt: review.updated_at,
    };

    const ownsDraft =
      review.status === "Draft" &&
      review.reviewer_id === authData.user.id;

    return {
      ...mapped,
      canEdit: ownsDraft,
      canDelete: ownsDraft,
      canFinalize: ownsDraft,
    };
  });

  return {
    ok: true,
    employees,
    activeEmployeeIds,
    tasks,
    reviews,
    canManage: true,
    reviewerNameFallback: true,
    limitation:
      "Reviewer display names are unavailable under the current profile RLS; the interface uses a clearly identified fallback.",
  };
}