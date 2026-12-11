import { createClient } from "@/lib/supabase/server";
import { resolveSessionUser } from "@/lib/auth";

export async function getHrmContext() {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false as const,
      reason: "unavailable" as const,
      error: "Supabase is not configured. Set the required environment variables.",
    };
  }

  const session = await resolveSessionUser(supabase);
  if (!session.ok) {
    return {
      ok: false as const,
      reason: "unavailable" as const,
      error: session.error,
    };
  }
  if (!session.user) {
    return {
      ok: false as const,
      reason: "unauthenticated" as const,
      error: "Please sign in to access the HRM workspace.",
    };
  }

  return {
    ok: true as const,
    supabase,
    user: session.user,
    organizationId: session.user.organizationId,
    canManage: session.user.role === "admin" || session.user.role === "manager",
    organizationName: "Social House Learning",
  };
}

export type HrmContext = Awaited<ReturnType<typeof getHrmContext>>;
