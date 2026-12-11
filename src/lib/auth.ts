import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "admin" | "manager" | "employee";
export type LoginPortal = "admin" | "hr" | "employee";

export interface SessionUser {
  id: string;
  organizationId: string;
  name: string;
  role: UserRole;
}

const LEGACY_SESSION_COOKIE = "shl_hrm_session";

const roleByPortal: Record<LoginPortal, UserRole> = {
  admin: "admin",
  hr: "manager",
  employee: "employee",
};

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "manager" || value === "employee";
}

export function isLoginPortal(value: string): value is LoginPortal {
  return value === "admin" || value === "hr" || value === "employee";
}

export async function resolveSessionUser(supabase: SupabaseClient) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) {
    if (authError.name === "AuthSessionMissingError") {
      return { ok: true as const, user: null };
    }
    console.error("Could not verify the Supabase Auth user:", authError.message);
    return { ok: false as const, error: "Unable to verify your sign-in." };
  }
  if (!authData.user) return { ok: true as const, user: null };

  const { data: profiles, error: profileError } = await supabase.rpc(
    "get_my_hrm_profile",
  );
  if (profileError) {
    console.error("Could not load the authenticated HRM profile:", profileError.message);
    return { ok: false as const, error: "Unable to verify your HRM profile." };
  }

  const profile = Array.isArray(profiles) ? profiles[0] : null;
  if (
    !profile ||
    !isUserRole(profile.role) ||
    typeof profile.organization_id !== "string" ||
    typeof profile.full_name !== "string"
  ) {
    return { ok: true as const, user: null };
  }

  return {
    ok: true as const,
    user: {
      id: authData.user.id,
      organizationId: profile.organization_id,
      name: profile.full_name,
      role: profile.role,
    },
  };
}

export async function authenticateUser(
  portal: LoginPortal,
  email: string,
  password: string,
): Promise<SessionUser | null> {
  const supabase = await createClient();
  if (!supabase) {
    throw new Error("Supabase Auth is not configured.");
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (signInError) {
    if (signInError.status !== 400 && signInError.status !== 422) {
      console.error("Supabase Auth sign-in failed:", signInError.message);
    }
    return null;
  }

  const sessionResult = await resolveSessionUser(supabase);
  if (
    !sessionResult.ok ||
    !sessionResult.user ||
    sessionResult.user.role !== roleByPortal[portal]
  ) {
    const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
    if (signOutError) {
      console.error("Could not clear a rejected Supabase session:", signOutError.message);
      throw new Error("Could not safely finish the sign-in attempt.");
    }
    return null;
  }

  return sessionResult.user;
}

export async function getSession(): Promise<SessionUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const result = await resolveSessionUser(supabase);
  return result.ok ? result.user : null;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(LEGACY_SESSION_COOKIE);

  const supabase = await createClient();
  if (!supabase) return;

  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    console.error("Supabase Auth sign-out failed:", error.message);
    throw new Error("Could not safely sign out.");
  }
}

export function getRoleHomePath(role: UserRole): string {
  const paths: Record<UserRole, string> = {
    admin: "/dashboard",
    manager: "/dashboard",
    employee: "/dashboard",
  };
  return paths[role];
}
