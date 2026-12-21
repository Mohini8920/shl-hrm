import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmployeePermissions } from "./types";

/**
 * Resolves Employee Management permissions using the unified Supabase Auth
 * model on `main` (fail-closed: defaults to read-only member if unverified).
 */
export async function getEmployeePermissions(
  supabase: SupabaseClient,
  organizationId: string,
  contextCanManage?: boolean,
): Promise<EmployeePermissions> {
  if (typeof contextCanManage === "boolean") {
    return contextCanManage
      ? { canManage: true, mode: "authenticated-manager" }
      : { canManage: false, mode: "authenticated-member" };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { canManage: false, mode: "authenticated-member" };
  }

  const { data, error } = await supabase.rpc("can_manage_hrm", {
    target_organization_id: organizationId,
  });
  if (error) {
    console.error("Could not evaluate HRM employee permissions:", error.message);
    return { canManage: false, mode: "authenticated-member" };
  }

  return data === true
    ? { canManage: true, mode: "authenticated-manager" }
    : { canManage: false, mode: "authenticated-member" };
}
