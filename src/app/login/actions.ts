"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyHrmMembership } from "@/lib/hrm/context";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  success?: string;
} | null;

const emailSchema = z.email().max(254);

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const emailValue = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const emailResult = emailSchema.safeParse(emailValue);

  if (!emailResult.success || !password || password.length > 1024) {
    return { error: "Enter a valid email address and password." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      error: "Sign-in is not configured yet. Please contact your administrator.",
    };
  }

  let accessResult;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailResult.data.toLowerCase(),
      password,
    });
    if (error || !data.user) {
      return { error: "We couldn't sign you in with those details. Try again." };
    }

    accessResult = await verifyHrmMembership(supabase);
  } catch {
    await supabase.auth.signOut().catch(() => undefined);
    return { error: "Sign-in is temporarily unavailable. Please try again." };
  }

  if (!accessResult.ok) {
    await supabase.auth.signOut().catch(() => undefined);
    return {
      error:
        accessResult.reason === "not-member"
          ? "This SHL account is not assigned to the HRM workspace. Contact your administrator."
          : "We couldn't verify your HRM access. Please try again later.",
    };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  if (supabase) {
    await supabase.auth.signOut().catch(() => undefined);
  }
  redirect("/login");
}

export async function requestPasswordResetAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const emailResult = emailSchema.safeParse(
    String(formData.get("email") ?? "").trim()
  );
  if (!emailResult.success) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      error: "Password recovery is not configured yet. Please contact your administrator.",
    };
  }

  const appOrigin = await getAppOrigin();
  if (!appOrigin) {
    return {
      error: "Password recovery is unavailable until the app URL is configured.",
    };
  }

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/+$/, "") ?? "";
  const redirectTo = new URL(`${basePath}/auth/callback`, appOrigin);
  redirectTo.searchParams.set("next", "/reset-password");

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      emailResult.data.toLowerCase(),
      { redirectTo: redirectTo.toString() }
    );
    if (error) {
      return {
        error: "We couldn't send a reset link right now. Please try again later.",
      };
    }
  } catch {
    return {
      error: "We couldn't send a reset link right now. Please try again later.",
    };
  }

  return {
    success: "If an account exists for that email, a password reset link is on its way.",
  };
}

export async function updatePasswordAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("passwordConfirmation") ?? "");

  if (password.length < 8 || password.length > 128) {
    return { error: "Choose a password between 8 and 128 characters." };
  }
  if (password !== confirmation) {
    return { error: "The passwords do not match." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { error: "Password recovery is temporarily unavailable." };
  }

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      return { error: "This reset link has expired. Request a new one to continue." };
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return {
        error: "We couldn't update your password. Choose a different password and try again.",
      };
    }
  } catch {
    return { error: "We couldn't update your password. Please try again." };
  }

  redirect("/dashboard");
}

async function getAppOrigin(): Promise<string | null> {
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN;
  const requestOrigin = (await headers()).get("origin");
  const value = configuredOrigin || requestOrigin;
  if (!value) return null;

  try {
    const parsed = new URL(value);
    if (
      parsed.protocol !== "https:" &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}
