"use server";

import { revalidatePath } from "next/cache";
import { getHrmContext } from "@/lib/hrm/context";
import {
  performanceReviewIdSchema,
  performanceReviewSchema,
  type ValidatedPerformanceReviewInput,
} from "@/lib/hrm/performance-schema";
import type { PerformanceActionResult } from "@/lib/hrm/performance-data-types";

function databaseErrorMessage(
  error: { code?: string; message?: string } | null,
  fallback: string
): string {
  if (!error) return fallback;

  switch (error.code) {
    case "23505":
      return "A review already exists for this employee and period.";
    case "23514":
      if (error.message?.includes("active employee")) {
        return "Select an active employee for this review.";
      }
      if (error.message?.includes("future")) {
        return "Review period cannot end in the future.";
      }
      if (error.message?.includes("feedback")) {
        return "Manager feedback is required to finalize a review.";
      }
      if (error.message?.includes("Finalized")) {
        return "Finalized performance reviews cannot be modified or deleted.";
      }
      if (error.message?.includes("identity")) {
        return "Review identity and creator cannot be changed.";
      }
      return "Invalid performance review details.";
    case "23503":
      return "The selected employee or reviewer is no longer available.";
    case "42501":
      return "You do not have permission to perform this operation.";
    case "428C9":
      return "Calculated and protected review fields cannot be changed.";
    case "40001":
    case "40P01":
      return "A concurrent operation occurred. Refresh and try again.";
    default:
      return fallback;
  }
}

async function getPerformanceManagerContext() {
  if (process.env.HRM_PERFORMANCE_LIVE_ENABLED !== "true") {
    return {
      ok: false as const,
      error: "Performance database mode is disabled.",
    };
  }

  const context = await getHrmContext();
  if (!context.ok) return { ok: false as const, error: context.error };

  const { data: authData, error: authError } =
    await context.supabase.auth.getUser();

  if (authError || !authData.user) {
    return {
      ok: false as const,
      error: "Please sign in to manage performance reviews.",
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

function reviewPayload(input: ValidatedPerformanceReviewInput) {
  return {
    employee_id: input.employeeId,
    period_start: input.periodStart,
    period_end: input.periodEnd,
    quality_of_work: input.ratings.qualityOfWork,
    productivity: input.ratings.productivity,
    communication: input.ratings.communication,
    teamwork: input.ratings.teamwork,
    reliability: input.ratings.reliability,
    strengths: input.strengths,
    improvements: input.improvements,
    feedback: input.feedback,
    goals: input.goals,
    status: input.status,
  };
}

async function verifyActiveEmployee(
  context: Awaited<ReturnType<typeof getPerformanceManagerContext>>,
  employeeId: string
) {
  if (!context.ok) {
    return { ok: false as const, error: context.error };
  }

  const { data, error } = await context.supabase
    .from("employees")
    .select("id")
    .eq("organization_id", context.organizationId)
    .eq("id", employeeId)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    console.error("Employee verification failed:", error.message);
    return {
      ok: false as const,
      error: "Unable to verify the selected employee. Please try again.",
    };
  }

  if (!data) {
    return {
      ok: false as const,
      error: "Select an active employee for this review.",
    };
  }

  return { ok: true as const };
}

function refreshPerformancePage() {
  revalidatePath("/performance");
}

export async function createPerformanceReview(
  input: unknown
): Promise<PerformanceActionResult> {
  const parsed = performanceReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid performance review.",
    };
  }

  const context = await getPerformanceManagerContext();
  if (!context.ok) return { ok: false, error: context.error };

  const employeeCheck = await verifyActiveEmployee(
    context,
    parsed.data.employeeId
  );
  if (!employeeCheck.ok) {
    return employeeCheck;
  }

  const { data, error } = await context.supabase
    .from("performance_reviews")
    .insert({
      ...reviewPayload(parsed.data),
      organization_id: context.organizationId,
    })
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Performance review creation failed:", error?.message);
    return {
      ok: false,
      error: databaseErrorMessage(
        error,
        "Unable to create the performance review."
      ),
    };
  }

  refreshPerformancePage();
  return {
    ok: true,
    success:
      parsed.data.status === "Finalized"
        ? "Performance review finalized successfully."
        : "Performance review draft created successfully.",
  };
}

export async function updatePerformanceReview(
  reviewId: string,
  input: unknown,
  expectedUpdatedAt?: string
): Promise<PerformanceActionResult> {
  if (!performanceReviewIdSchema.safeParse(reviewId).success) {
    return { ok: false, error: "Invalid review ID." };
  }

  const parsed = performanceReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid performance review.",
    };
  }
  if (parsed.data.status === "Finalized") {
    return {
      ok: false,
      error: "Use the finalization action to finalize a review.",
    };
  }

  const context = await getPerformanceManagerContext();
  if (!context.ok) return { ok: false, error: context.error };

  const { data: existing, error: fetchError } =
    await context.supabase
      .from("performance_reviews")
      .select("id, employee_id, reviewer_id, status, updated_at")
      .eq("id", reviewId)
      .eq("organization_id", context.organizationId)
      .maybeSingle();

  if (fetchError) {
    console.error("Performance review lookup failed:", fetchError.message);
    return { ok: false, error: "Unable to load the review." };
  }
  if (!existing) {
    return { ok: false, error: "Review not found." };
  }
  if (existing.status !== "Draft") {
    return {
      ok: false,
      error: "Finalized performance reviews cannot be modified.",
    };
  }
  if (existing.reviewer_id !== context.userId) {
    return {
      ok: false,
      error: "Only the original reviewer can edit this draft.",
    };
  }

  if (parsed.data.employeeId !== existing.employee_id) {
    const employeeCheck = await verifyActiveEmployee(
      context,
      parsed.data.employeeId
    );
    if (!employeeCheck.ok) {
      return {
        ok: false,
        error:
          employeeCheck.error ===
          "Select an active employee for this review."
            ? "Select an active employee for reassignment."
            : employeeCheck.error,
      };
    }
  }

  let updateQuery = context.supabase
    .from("performance_reviews")
    .update(reviewPayload(parsed.data))
    .eq("id", reviewId)
    .eq("organization_id", context.organizationId)
    .eq("status", "Draft")
    .eq("reviewer_id", context.userId);

  if (expectedUpdatedAt) {
    updateQuery = updateQuery.eq("updated_at", expectedUpdatedAt);
  }

  const { data, error } = await updateQuery.select("id").maybeSingle();

  if (error || !data) {
    console.error("Performance review update failed:", error?.message);
    return {
      ok: false,
      error: databaseErrorMessage(
        error,
        "The draft could not be updated. Refresh and try again."
      ),
    };
  }

  refreshPerformancePage();
  return { ok: true, success: "Performance review draft updated successfully." };
}

export async function deletePerformanceReview(
  reviewId: string
): Promise<PerformanceActionResult> {
  if (!performanceReviewIdSchema.safeParse(reviewId).success) {
    return { ok: false, error: "Invalid review ID." };
  }

  const context = await getPerformanceManagerContext();
  if (!context.ok) return { ok: false, error: context.error };

  const { data: existing, error: fetchError } =
    await context.supabase
      .from("performance_reviews")
      .select("employee_id, reviewer_id, status")
      .eq("id", reviewId)
      .eq("organization_id", context.organizationId)
      .maybeSingle();

  if (fetchError) {
    console.error("Performance review delete lookup failed:", fetchError.message);
    return { ok: false, error: "Unable to load the review." };
  }
  if (!existing) return { ok: false, error: "Review not found." };
  if (existing.status !== "Draft") {
    return {
      ok: false,
      error: "Finalized performance reviews cannot be deleted.",
    };
  }
  if (existing.reviewer_id !== context.userId) {
    return {
      ok: false,
      error: "Only the original reviewer can delete this draft.",
    };
  }

  const { data, error } = await context.supabase
    .from("performance_reviews")
    .delete()
    .eq("id", reviewId)
    .eq("organization_id", context.organizationId)
    .eq("status", "Draft")
    .eq("reviewer_id", context.userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Performance review deletion failed:", error?.message);
    return {
      ok: false,
      error: databaseErrorMessage(
        error,
        "The draft could not be deleted. Refresh and try again."
      ),
    };
  }

  refreshPerformancePage();
  return { ok: true, success: "Draft review deleted successfully." };
}

export async function finalizePerformanceReview(
  reviewId: string,
  input: unknown,
  expectedUpdatedAt?: string
): Promise<PerformanceActionResult> {
  if (!performanceReviewIdSchema.safeParse(reviewId).success) {
    return { ok: false, error: "Invalid review ID." };
  }

  const parsed = performanceReviewSchema.safeParse({
    ...(typeof input === "object" && input !== null ? input : {}),
    status: "Finalized",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid finalization details.",
    };
  }

  const context = await getPerformanceManagerContext();
  if (!context.ok) return { ok: false, error: context.error };

  const { data: existing, error: fetchError } =
    await context.supabase
      .from("performance_reviews")
      .select("employee_id, reviewer_id, status")
      .eq("id", reviewId)
      .eq("organization_id", context.organizationId)
      .maybeSingle();

  if (fetchError) {
    console.error("Performance review finalization lookup failed:", fetchError.message);
    return { ok: false, error: "Unable to load the review." };
  }
  if (!existing) return { ok: false, error: "Review not found." };
  if (existing.status !== "Draft") {
    return {
      ok: false,
      error: "Finalized performance reviews cannot be modified.",
    };
  }
  if (existing.reviewer_id !== context.userId) {
    return {
      ok: false,
      error: "Only the original reviewer can finalize this draft.",
    };
  }

  if (parsed.data.employeeId !== existing.employee_id) {
    const employeeCheck = await verifyActiveEmployee(
      context,
      parsed.data.employeeId
    );
    if (!employeeCheck.ok) {
      return {
        ok: false,
        error:
          employeeCheck.error ===
          "Select an active employee for this review."
            ? "Select an active employee for reassignment."
            : employeeCheck.error,
      };
    }
  }

  let updateQuery = context.supabase
    .from("performance_reviews")
    .update(reviewPayload(parsed.data))
    .eq("id", reviewId)
    .eq("organization_id", context.organizationId)
    .eq("status", "Draft")
    .eq("reviewer_id", context.userId);

  if (expectedUpdatedAt) {
    updateQuery = updateQuery.eq("updated_at", expectedUpdatedAt);
  }

  const { data, error } = await updateQuery.select("id").maybeSingle();

  if (error || !data) {
    console.error("Performance review finalization failed:", error?.message);
    return {
      ok: false,
      error: databaseErrorMessage(
        error,
        "The review could not be finalized."
      ),
    };
  }

  refreshPerformancePage();
  return {
    ok: true,
    success: "Performance review finalized successfully.",
  };
}