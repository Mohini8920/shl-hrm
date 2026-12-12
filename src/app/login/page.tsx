import { getSession } from "@/lib/auth";
import { AuthLayout } from "./auth-layout";
import { LoginForm } from "./login-form";
import { logoutAction } from "./actions";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();

  return (
    <AuthLayout
      footer={<p>Sign in with your SHL work email. Access is limited to HR and Admin accounts.</p>}
    >
      {session && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-md border border-[#dfddd5] bg-white px-4 py-3">
          <p className="min-w-0 text-xs leading-5 text-[#65655f]">
            Signed in as <span className="font-medium text-[#292b29]">{session.email}</span> ({session.role === "admin" ? "Admin" : "HR"})
          </p>
          <form action={logoutAction}>
            <button className="shrink-0 text-xs font-semibold text-[#514ed5] hover:underline" type="submit">
              Sign out
            </button>
          </form>
        </div>
      )}
      <LoginForm initialRole={session?.role} />
    </AuthLayout>
  );
}
