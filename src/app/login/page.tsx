import { redirect } from "next/navigation";
import { getRoleHomePath, getSession } from "@/lib/auth";
import { AuthLayout } from "./auth-layout";
import { LoginForm } from "./login-form";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(getRoleHomePath(session.role));

  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
