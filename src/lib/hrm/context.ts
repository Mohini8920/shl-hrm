import { createClient } from "@/lib/supabase/server";

export async function getHrmContext() {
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
    organizationId,
    organizationName: "Social House Learning",
  };
}

export type HrmContext = Awaited<ReturnType<typeof getHrmContext>>;
