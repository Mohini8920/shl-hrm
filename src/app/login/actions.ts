"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  authenticateUser,
  destroySession,
  getRoleHomePath,
  isLoginPortal,
} from "@/lib/auth";

export async function loginAction(
  _prevState: { error?: string } | null,
  formData: FormData
) {
  const roleValue = formData.get("role");
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");

  if (typeof roleValue !== "string" || !isLoginPortal(roleValue)) {
    return { error: "Please select a valid role." };
  }
  if (typeof emailValue !== "string" || typeof passwordValue !== "string") {
    return { error: "Enter your work email and password." };
  }

  const credentials = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1),
  }).safeParse({ email: emailValue, password: passwordValue });
  if (!credentials.success) {
    return { error: "Enter a valid work email and password." };
  }

  const user = await authenticateUser(
    roleValue,
    credentials.data.email,
    credentials.data.password,
  );
  if (!user) {
    return { error: "Unable to sign in with those credentials for the selected portal." };
  }

  redirect(getRoleHomePath(user.role));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}