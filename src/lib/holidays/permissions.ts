import type { SupabaseClient } from "@supabase/supabase-js";
import type { HolidayPermissions } from "./types";

export async function getHolidayPermissions(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<HolidayPermissions> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { canManage: false, mode: "authenticated-member" };
  }

  const { data, error } = await supabase.rpc("can_manage_hrm", {
    target_organization_id: organizationId,
  });
  if (error) {
    console.error("Could not evaluate HRM permissions:", error.message);
    return { canManage: false, mode: "authenticated-member" };
  }

  return data === true
    ? { canManage: true, mode: "authenticated-manager" }
    : { canManage: false, mode: "authenticated-member" };
}
