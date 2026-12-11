import type { SupabaseClient } from "@supabase/supabase-js";
import type { HolidayPermissions } from "./types";

export async function getHolidayPermissions(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<HolidayPermissions> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    console.error("Could not verify holiday permissions user:", userError.message);
    return { canManage: false, mode: "unauthenticated" };
  }
  if (!userData.user) {
    return { canManage: false, mode: "unauthenticated" };
  }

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
