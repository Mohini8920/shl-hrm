"use server";

import { redirect } from "next/navigation";
import {
  authenticateUser,
  destroySession,
  getRoleHomePath,
  type UserRole,
} from "@/lib/auth";

export async function loginAction(
  _prevState: { error?: string } | null,
  formData: FormData
) {
  const roleValue = String(formData.get("role") || "").trim();
  const id = String(formData.get("id") || "").trim();
  const password = String(formData.get("password") || "");

  if (!["admin", "hr"].includes(roleValue)) {
    return { error: "Please select a valid role." };
  }
  if (!id || id.length > 254 || !password || password.length > 1024) {
    return { error: "Enter your ID and password." };
  }

  const role = roleValue as UserRole;
  const result = await authenticateUser(role, id, password);
  if (!result.user) return { error: result.error ?? "Sign-in failed. Try again." };
  redirect(getRoleHomePath(result.user.role));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
