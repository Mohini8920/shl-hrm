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
  const role = String(formData.get("role") || "").trim() as UserRole;
  const id = String(formData.get("id") || "");
  const password = String(formData.get("password") || "");

  if (!["admin", "hr", "employee"].includes(role)) {
    return { error: "Please select a valid role." };
  }

  const user = await authenticateUser(role, id, password);
  if (!user || user.role !== role) {
    return { error: "Invalid ID or password for the selected role." };
  }

  await createSession(user);
  redirect(getRoleHomePath(user.role));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}