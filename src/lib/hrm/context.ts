import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";

export async function getHrmContext() {
  const session = await getSession();
  if (!session) {
    return { ok: false as const, error: "Sign in to access the HRM workspace." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { ok: false as const, error: "Supabase is not configured. Set the required environment variables." };
  }

  const { data: organizationId, error } = await supabase.rpc("hrm_public_organization_id");
  if (error || typeof organizationId !== "string") {
    console.error("Could not resolve the public HRM organization:", error?.message ?? "No organization ID returned.");
    return {
      ok: false as const,
      error: "HRM database setup is incomplete. Apply the HRM foundation and public-access migrations, and ensure exactly one Social House Learning organization exists.",
    };
  }

  return {
    ok: true as const,
    supabase,
    session,
    organizationId,
    organizationName: "Social House Learning",
  };
}

export type HrmContext = Awaited<ReturnType<typeof getHrmContext>>;
