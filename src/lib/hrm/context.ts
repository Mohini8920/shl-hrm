import { createClient } from "@/lib/supabase/server";
import { resolveSessionUser } from "@/lib/auth";

export async function getHrmContext() {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false as const,
      reason: "unavailable" as const,
      error: "Supabase is not configured. Add the project URL and public key to the app environment.",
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
      error: "Sign in with an HR or Admin account to access the HRM workspace.",
    };
  }

  return {
    ok: true as const,
    supabase,
    user: session.user,
    session: session.user,
    organizationId: session.user.organizationId,
    canManage: session.user.role === "admin" || session.user.role === "hr",
    organizationName: "Social House Learning",
  };
}

export type HrmContext = Awaited<ReturnType<typeof getHrmContext>>;
