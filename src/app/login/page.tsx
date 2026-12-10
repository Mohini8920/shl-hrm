import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthLayout } from "./auth-layout";
import { LoginForm } from "./login-form";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <AuthLayout
      eyebrow="SHL Human Resources"
      title="Welcome back."
      description="Sign in to continue to your people operations workspace."
    >
      <LoginForm />
    </AuthLayout>
  );
}
