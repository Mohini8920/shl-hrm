import { getHrmContext } from "./context";

/** Shared feature and authorization gate for payroll reads and mutations. */
export async function getPayrollManagerContext() {
  if (process.env.HRM_PAYROLL_LIVE_ENABLED !== "true") {
    return { ok: false as const, error: "Payroll database mode is disabled." };
  }

  const context = await getHrmContext();
  if (!context.ok) return { ok: false as const, error: context.error };
  if (!context.canManage) {
    return { ok: false as const, error: "HR or Admin access is required for payroll." };
  }

  const { data: authData, error: authError } =
    await context.supabase.auth.getUser();
  if (authError || !authData.user) {
    return { ok: false as const, error: "Please sign in to manage payroll." };
  }

  const { data: allowed, error: permissionError } =
    await context.supabase.rpc("can_manage_hrm", {
      target_organization_id: context.organizationId,
    });
  if (permissionError || allowed !== true) {
    return { ok: false as const, error: "HR or Admin access is required for payroll." };
  }

  return { ...context, ok: true as const, userId: authData.user.id };
}
