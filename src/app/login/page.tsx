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
      eyebrow="SHL HRM"
      title="Sign in"
      description="Use your SHL account to continue."
    >
      <LoginForm />
    </AuthLayout>
  );
}
