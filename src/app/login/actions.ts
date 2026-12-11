"use server";

import { redirect } from "next/navigation";
import {
  authenticateUser,
  createSession,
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

  if (!["admin", "hr", "employee"].includes(roleValue)) {
    return { error: "Please select a valid role." };
  }
  if (!id || id.length > 254 || !password || password.length > 1024) {
    return { error: "Enter your ID and password." };
  }

  const role = roleValue as UserRole;

  const user = await authenticateUser(role, id, password);
  if (!user || user.role !== role) {
    return { error: "Invalid ID or password for the selected role." };
  }

  if (!(await createSession(user))) {
    return { error: "Sign-in is not configured. Ask an administrator to set AUTH_SECRET." };
  }
  redirect(getRoleHomePath(user.role));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
