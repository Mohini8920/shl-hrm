import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthLayout } from "@/app/login/auth-layout";
import { ResetPasswordForm } from "./reset-password-form";

export const instant = false;

export default async function ResetPasswordPage() {
  const session = await getSession();
  if (!session) redirect("/forgot-password?expired=1");

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="Create a new password"
      description="Choose a new password with at least 8 characters."
    >
      <ResetPasswordForm />
    </AuthLayout>
  );
}
