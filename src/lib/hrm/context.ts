import { createClient } from "@/lib/supabase/server";

export async function getHrmContext() {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false as const, error: "Supabase is not configured. Set the required environment variables." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false as const, error: "Your session expired. Sign in again." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id,organization_id,role,full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Could not load shared SHL profile:", profileError.message);
    return { ok: false as const, error: "Your SHL profile could not be loaded." };
  }
  if (!profile?.organization_id) {
    return {
      ok: false as const,
      error: "Your Google account is not assigned to an SHL organization yet.",
    };
  }

  return { ok: true as const, supabase, user, profile, organizationId: profile.organization_id };
}

export type HrmContext = Awaited<ReturnType<typeof getHrmContext>>;
