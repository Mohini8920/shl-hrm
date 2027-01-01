
"use server";

import { revalidatePath } from "next/cache";
import { getHrmContext } from "@/lib/hrm/context";

import {
  taskSchema,
  taskIdSchema,
  taskStatusSchema,
  type ValidatedTaskInput,
} from "@/lib/hrm/task-schema";

type TaskActionResult = {
  success?: string;
  error?: string;
};


// ========================================
// 1. DATABASE ERROR HANDLING
// ========================================

function getTaskErrorMessage(
  error: { code?: string; message?: string } | null,
  fallback: string
): string {

  if (!error) return fallback;

  if (
    error.code === "23514" &&
    error.message ===
      "Tasks can only be assigned to active employees in the same organization."
  ) {
    return "Please select an active employee for this task.";
  }

  switch (error.code) {

    case "23514":
      return "Invalid task details. Please check dates, status and progress.";

    case "23503":
      return "A related record is missing or unavailable. Refresh and try again.";

    case "23505":
      return "A conflicting record already exists.";

    case "42501":
      return "You do not have permission to perform this operation.";

    case "40001":
    case "40P01":
      return "A concurrent operation occurred. Please try again.";

    default:
      return fallback;
  }
}


// ========================================
// 2. VERIFY MANAGER ACCESS
// ========================================

async function getTaskManagerContext() {

  if (process.env.HRM_TASKS_LIVE_ENABLED !== "true") {
    return {
      ok: false as const,
      error: "Task database mode is disabled.",
    };
  }

  const context = await getHrmContext();

  if (!context.ok) {
    return {
      ok: false as const,
      error: context.error,
    };
  }

  const { data: authData, error: authError } =
    await context.supabase.auth.getUser();

  if (authError || !authData.user) {
    return {
      ok: false as const,
      error: "Please sign in to manage tasks.",
    };
  }

  const { data: allowed, error: permissionError } =
    await context.supabase.rpc("can_manage_hrm", {
      target_organization_id: context.organizationId,
    });

  if (permissionError || allowed !== true) {
    return {
      ok: false as const,
      error: "Manager or admin access is required.",
    };
  }

  return {
    ...context,
    userId: authData.user.id,
  };
}


// ========================================
// 3. CONVERT FRONTEND DATA TO DATABASE DATA
// ========================================

function taskPayload(data: ValidatedTaskInput) {
  return {
    title: data.title,
    description: data.description,
    employee_id: data.employeeId,
    priority: data.priority,
    status: data.status,
    progress: data.progress,
    start_date: data.startDate,
    due_date: data.dueDate,
  };
}


// ========================================
// 4. REFRESH RELATED PAGES
// ========================================

function refreshTaskPages() {
  revalidatePath("/tasks");
}


// ========================================
// 5. CREATE TASK
// ========================================

export async function createTask(
  input: unknown
): Promise<TaskActionResult> {

  const parsed = taskSchema.safeParse(input);

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Invalid task details.",
    };
  }

  const context = await getTaskManagerContext();

  if (!context.ok) {
    return { error: context.error };
  }

  const { data, error } = await context.supabase
    .from("tasks")
    .insert({
      ...taskPayload(parsed.data),
      organization_id: context.organizationId,
    })
    .select("id")
    .single();

  if (error || !data) {

    console.error(
      "Task creation failed:",
      error?.message
    );

    return {
      error: getTaskErrorMessage(
        error,
        "Unable to create task. Please try again."
      ),
    };
  }

  refreshTaskPages();

  return {
    success: "Task created successfully.",
  };
}


// ========================================
// 6. UPDATE TASK
// ========================================

export async function updateTask(
  taskId: string,
  input: unknown
): Promise<TaskActionResult> {

  if (!taskIdSchema.safeParse(taskId).success) {
    return {
      error: "Invalid task ID.",
    };
  }

  const parsed = taskSchema.safeParse(input);

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Invalid task details.",
    };
  }

  const context = await getTaskManagerContext();

  if (!context.ok) {
    return { error: context.error };
  }

  const { data, error } = await context.supabase
    .from("tasks")
    .update(taskPayload(parsed.data))
    .eq("id", taskId)
    .eq("organization_id", context.organizationId)
    .select("id")
    .maybeSingle();

  if (error || !data) {

    console.error(
      "Task update failed:",
      error?.message
    );

    return {
      error: getTaskErrorMessage(
        error,
        "Task could not be updated. Refresh and try again."
      ),
    };
  }

  refreshTaskPages();

  return {
    success: "Task updated successfully.",
  };
}


// ========================================
// 7. DELETE TASK
// ========================================

export async function deleteTask(
  taskId: string
): Promise<TaskActionResult> {

  if (!taskIdSchema.safeParse(taskId).success) {
    return {
      error: "Invalid task ID.",
    };
  }

  const context = await getTaskManagerContext();

  if (!context.ok) {
    return { error: context.error };
  }

  const { data, error } = await context.supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("organization_id", context.organizationId)
    .select("id")
    .maybeSingle();

  if (error || !data) {

    console.error(
      "Task deletion failed:",
      error?.message
    );

    return {
      error: getTaskErrorMessage(
        error,
        "Task could not be deleted. Refresh and try again."
      ),
    };
  }

  refreshTaskPages();

  return {
    success: "Task deleted successfully.",
  };
}


// ========================================
// 8. UPDATE TASK STATUS
// ========================================

export async function updateTaskStatus(
  taskId: string,
  newStatus: unknown
): Promise<TaskActionResult> {

  if (!taskIdSchema.safeParse(taskId).success) {
    return {
      error: "Invalid task ID.",
    };
  }

  const parsedStatus =
    taskStatusSchema.safeParse(newStatus);

  if (!parsedStatus.success) {
    return {
      error: "Invalid task status.",
    };
  }

  const context = await getTaskManagerContext();

  if (!context.ok) {
    return { error: context.error };
  }

  const { data: task, error: fetchError } =
    await context.supabase
      .from("tasks")
      .select("progress, updated_at")
      .eq("id", taskId)
      .eq("organization_id", context.organizationId)
      .maybeSingle();

  if (fetchError) {

    console.error(
      "Task fetching failed:",
      fetchError.message
    );

    return {
      error: getTaskErrorMessage(
        fetchError,
        "Unable to load task. Please try again."
      ),
    };
  }

  if (!task) {
    return {
      error: "Task not found.",
    };
  }

  const progress =
    parsedStatus.data === "Completed"
      ? 100
      : Math.min(task.progress, 99);

  const { data, error } = await context.supabase
    .from("tasks")
    .update({
      status: parsedStatus.data,
      progress,
    })
    .eq("id", taskId)
    .eq("organization_id", context.organizationId)
    .eq("updated_at", task.updated_at)
    .select("id")
    .maybeSingle();

  if (error || !data) {

    console.error(
      "Task status update failed:",
      error?.message
    );

    return {
      error: getTaskErrorMessage(
        error,
        "Status could not be updated. Refresh and try again."
      ),
    };
  }

  refreshTaskPages();

  return {
    success: "Task status updated successfully.",
  };
}
