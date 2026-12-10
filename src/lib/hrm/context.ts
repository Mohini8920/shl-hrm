import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function verifyHrmMembership(supabase: SupabaseClient) {
  try {
    const { data: organizationId, error: organizationError } = await supabase.rpc(
      "hrm_public_organization_id"
    );
    if (organizationError || typeof organizationId !== "string") {
      console.error(
        "Could not resolve the HRM organization:",
        organizationError?.message ?? "No organization ID returned."
      );
      return { ok: false as const, reason: "unavailable" as const };
    }

    const { data: isMember, error: membershipError } = await supabase.rpc(
      "is_hrm_member",
      { target_organization_id: organizationId }
    );
    if (membershipError) {
      console.error("Could not verify HRM membership:", membershipError.message);
      return { ok: false as const, reason: "unavailable" as const };
    }
    if (isMember !== true) {
      return { ok: false as const, reason: "not-member" as const };
    }

    return { ok: true as const, organizationId };
  } catch {
    console.error("Could not verify HRM workspace access.");
    return { ok: false as const, reason: "unavailable" as const };
  }
}

export async function getHrmContext() {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false as const, error: "Supabase is not configured. Set the required environment variables." };
  }

  let authenticated = false;
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    authenticated = !authError && Boolean(authData.user);
  } catch {
    authenticated = false;
  }
  if (!authenticated) {
    return {
      ok: false as const,
      error: "Sign in with an SHL account to access the HRM workspace.",
    };
  }

  const membership = await verifyHrmMembership(supabase);
  if (!membership.ok) {
    return {
      ok: false as const,
      error:
        membership.reason === "not-member"
          ? "Your SHL account is not assigned to the HRM workspace. Contact your administrator."
          : "HRM access could not be verified. Check the database setup and try again.",
    };
  }

  return {
    ok: true as const,
    supabase,
    organizationId: membership.organizationId,
    organizationName: "Social House Learning",
  };
}

export type HrmContext = Awaited<ReturnType<typeof getHrmContext>>;
