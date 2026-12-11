import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "admin" | "hr";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  organizationId: string;
  role: UserRole;
}

type HrmProfile = {
  organization_id: string;
  full_name: string;
  role: string;
};

function isHrmProfile(value: unknown): value is HrmProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<HrmProfile>;
  return (
    typeof profile.organization_id === "string" &&
    typeof profile.full_name === "string" &&
    (profile.role === "admin" || profile.role === "manager")
  );
}

export async function resolveSessionUser(supabase: SupabaseClient) {
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    if (error.name === "AuthSessionMissingError") {
      return { ok: true as const, user: null };
    }
    console.error("Could not verify the Supabase Auth user:", error.message);
    return { ok: false as const, error: "Unable to verify your sign-in." };
  }
  if (!data.user) return { ok: true as const, user: null };

  const { data: profileData, error: profileError } = await supabase.rpc(
    "get_my_hrm_profile",
  );
  if (profileError) {
    console.error("Could not load the authenticated HRM profile:", profileError.message);
    return { ok: false as const, error: "Unable to verify your HRM profile." };
  }

  const profile = Array.isArray(profileData) ? profileData[0] : null;
  if (!isHrmProfile(profile)) return { ok: true as const, user: null };

  return {
    ok: true as const,
    user: {
      id: data.user.id,
      email: data.user.email ?? "",
      name: profile.full_name,
      organizationId: profile.organization_id,
      role: profile.role === "admin" ? "admin" as const : "hr" as const,
    },
  };
}

export async function authenticateUser(
  role: UserRole,
  email: string,
  password: string,
): Promise<{ user: SessionUser | null; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      user: null,
      error: "Supabase is not configured. Add the project URL and public key to the app environment.",
    };
  }

  // Clear a previous account first so changing portals cannot reuse its session.
  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) {
    console.error("Could not clear the previous Supabase session:", signOutError.message);
    return { user: null, error: "Could not switch accounts. Please try again." };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (signInError) {
    if (signInError.status !== 400 && signInError.status !== 422) {
      console.error("Supabase Auth sign-in failed:", signInError.message);
    }
    return { user: null, error: "Sign-in failed. Check your email and password." };
  }

  const session = await resolveSessionUser(supabase);
  if (!session.ok || !session.user) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      user: null,
      error: session.ok
        ? "This account does not have HR or Admin access. Contact your administrator."
        : session.error,
    };
  }

  if (session.user.role !== role) {
    await supabase.auth.signOut({ scope: "local" });
    const correctPortal = session.user.role === "admin" ? "Admin" : "HR";
    return {
      user: null,
      error: `This account belongs to the ${correctPortal} portal. Select ${correctPortal} and try again.`,
    };
  }

  return { user: session.user };
}

export async function getSession(): Promise<SessionUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const result = await resolveSessionUser(supabase);
  return result.ok ? result.user : null;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("shl_hrm_session");

  const supabase = await createClient();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    console.error("Supabase Auth sign-out failed:", error.message);
  }
}

export function getRoleHomePath(role: UserRole): string {
  const paths: Record<UserRole, string> = {
    admin: "/dashboard",
    hr: "/dashboard",
  };
  return paths[role];
}
