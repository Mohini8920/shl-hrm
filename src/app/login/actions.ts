// "use server";

// import { headers } from "next/headers";
// import { redirect } from "next/navigation";
// import { z } from "zod";
// import {
//   authenticateUser,
//   destroySession,
//   getRoleHomePath,
//   resolveSessionUser,
// } from "@/lib/auth";
// import { createClient } from "@/lib/supabase/server";

// export type AuthActionState = { error?: string; success?: string } | null;

// const emailSchema = z.email().max(254);

// export async function loginAction(
//   _prevState: AuthActionState,
//   formData: FormData
// ): Promise<AuthActionState> {
//   const id = String(formData.get("id") || "").trim();
//   const password = String(formData.get("password") || "");

//   if (!id || id.length > 254 || !password || password.length > 1024) {
//     return { error: "Enter your ID and password." };
//   }

//   const result = await authenticateUser(id, password);
//   if (!result.user) return { error: result.error ?? "Sign-in failed. Try again." };
//   redirect(getRoleHomePath(result.user.role));
// }

// export async function logoutAction() {
//   await destroySession();
//   redirect("/login");
// }

// export async function requestPasswordResetAction(
//   _previousState: AuthActionState,
//   formData: FormData,
// ): Promise<AuthActionState> {
//   const emailResult = emailSchema.safeParse(
//     String(formData.get("email") ?? "").trim().toLowerCase(),
//   );
//   if (!emailResult.success) {
//     return { error: "Enter a valid work email address." };
//   }

//   const supabase = await createClient();
//   if (!supabase) {
//     return { error: "Password reset is not configured yet. Contact your administrator." };
//   }

//   const appOrigin = await getAppOrigin();
//   if (!appOrigin) {
//     return { error: "Password reset is unavailable until the app URL is configured." };
//   }

//   const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/+$/, "") ?? "";
//   const redirectTo = new URL(`${basePath}/auth/callback`, appOrigin);
//   redirectTo.searchParams.set("next", "/reset-password");

//   try {
//     const { error } = await supabase.auth.resetPasswordForEmail(emailResult.data, {
//       redirectTo: redirectTo.toString(),
//     });
//     if (error) {
//       console.error("Supabase password reset request failed:", error.message);
//       return { error: "We couldn't send a reset link right now. Try again later." };
//     }
//   } catch {
//     return { error: "We couldn't send a reset link right now. Try again later." };
//   }

//   return {
//     success: "If an account matches that email, a password reset link is on its way.",
//   };
// }

// export async function updatePasswordAction(
//   _previousState: AuthActionState,
//   formData: FormData,
// ): Promise<AuthActionState> {
//   const password = String(formData.get("password") ?? "");
//   const confirmation = String(formData.get("passwordConfirmation") ?? "");

//   if (password.length < 8 || password.length > 128) {
//     return { error: "Choose a password between 8 and 128 characters." };
//   }
//   if (password !== confirmation) {
//     return { error: "The passwords don't match." };
//   }

//   const supabase = await createClient();
//   if (!supabase) {
//     return { error: "Password reset is temporarily unavailable." };
//   }

//   const session = await resolveSessionUser(supabase);
//   if (!session.ok || !session.user) {
//     return { error: "This reset link expired. Request a new one to continue." };
//   }

//   try {
//     const { error } = await supabase.auth.updateUser({ password });
//     if (error) {
//       console.error("Supabase password update failed:", error.message);
//       return { error: "We couldn't update your password. Try a different one." };
//     }
//   } catch {
//     return { error: "We couldn't update your password right now. Try again." };
//   }

//   redirect(getRoleHomePath(session.user.role));
// }

// async function getAppOrigin(): Promise<string | null> {
//   const configuredOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN;
//   const requestOrigin = (await headers()).get("origin");
//   const value = configuredOrigin || requestOrigin;
//   if (!value) return null;

//   try {
//     const parsed = new URL(value);
//     if (
//       parsed.protocol !== "https:" &&
//       parsed.hostname !== "localhost" &&
//       parsed.hostname !== "127.0.0.1"
//     ) {
//       return null;
//     }
//     return parsed.origin;
//   } catch {
//     return null;
//   }
// }



























"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  authenticateUser,
  destroySession,
  getRoleHomePath,
  resolveSessionUser,
} from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = { error?: string; success?: string } | null;

const emailSchema = z.email().max(254);

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const id = String(formData.get("id") || "").trim();
  const password = String(formData.get("password") || "");

  if (!id || id.length > 254 || !password || password.length > 1024) {
    return { error: "Enter your ID and password." };
  }

  const result = await authenticateUser(id, password);
  if (!result.user) return { error: result.error ?? "Sign-in failed. Try again." };
  redirect(getRoleHomePath(result.user.role, result.user.email));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function requestPasswordResetAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const emailResult = emailSchema.safeParse(
    String(formData.get("email") ?? "").trim().toLowerCase(),
  );
  if (!emailResult.success) {
    return { error: "Enter a valid work email address." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { error: "Password reset is not configured yet. Contact your administrator." };
  }

  const appOrigin = await getAppOrigin();
  if (!appOrigin) {
    return { error: "Password reset is unavailable until the app URL is configured." };
  }

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/+$/, "") ?? "";
  const redirectTo = new URL(`${basePath}/auth/callback`, appOrigin);
  redirectTo.searchParams.set("next", "/reset-password");

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(emailResult.data, {
      redirectTo: redirectTo.toString(),
    });
    if (error) {
      console.error("Supabase password reset request failed:", error.message);
      return { error: "We couldn't send a reset link right now. Try again later." };
    }
  } catch {
    return { error: "We couldn't send a reset link right now. Try again later." };
  }

  return {
    success: "If an account matches that email, a password reset link is on its way.",
  };
}

export async function updatePasswordAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("passwordConfirmation") ?? "");

  if (password.length < 8 || password.length > 128) {
    return { error: "Choose a password between 8 and 128 characters." };
  }
  if (password !== confirmation) {
    return { error: "The passwords don't match." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { error: "Password reset is temporarily unavailable." };
  }

  const session = await resolveSessionUser(supabase);
  if (!session.ok || !session.user) {
    return { error: "This reset link expired. Request a new one to continue." };
  }

  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      console.error("Supabase password update failed:", error.message);
      return { error: "We couldn't update your password. Try a different one." };
    }
  } catch {
    return { error: "We couldn't update your password right now. Try again." };
  }

  redirect(getRoleHomePath(session.user.role, session.user.email));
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