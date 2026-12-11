import type { SupabaseClient } from "@supabase/supabase-js";
import type { HolidayPermissions } from "./types";

/**
 * Resolves Holiday Calendar permissions using the existing Supabase auth session
 * and the existing `public.can_manage_hrm` RPC from the HRM foundation migration.
 *
 * - Authenticated user present -> delegates strictly to `can_manage_hrm(organizationId)`.
 *   Only `admin` / `manager` profiles receive write access; employees are read-only.
 * - No authenticated session -> matches the repository's current public-access mode
 *   enabled by `20261209180000_enable_public_hrm_access.sql`.
 */
export async function getHolidayPermissions(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<HolidayPermissions> {
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (!userError && userData?.user) {
    const { data: canManage, error: rpcError } = await supabase.rpc(
      "can_manage_hrm",
      { target_organization_id: organizationId },
    );

    if (rpcError) {
      console.error("Could not evaluate can_manage_hrm RPC:", rpcError.message);
      return { canManage: false, mode: "authenticated-employee" };
    }

    return canManage === true
      ? { canManage: true, mode: "authenticated-admin" }
      : { canManage: false, mode: "authenticated-employee" };
  }

  return { canManage: true, mode: "public-workspace" };
}
