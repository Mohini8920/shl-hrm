import { Info } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { AuthLayout } from "./auth-layout";
import { LoginForm } from "./login-form";
import { logoutAction } from "./actions";
import styles from "./auth-layout.module.css";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  const isSupabaseConfigured = getSupabaseConfig() !== null;

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to your SHL HRM workspace."
    >
      {!isSupabaseConfigured && (
        <div
          aria-live="polite"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-[#e8dec4] bg-[#fbf8f0] px-3.5 py-3 text-xs leading-5 text-[#6f5c33]"
          role="status"
        >
          <Info aria-hidden="true" className="mt-0.5 shrink-0" size={16} strokeWidth={1.8} />
          <p>Sign-in is temporarily unavailable.</p>
        </div>
      )}
      {session && (
        <div className={`${styles.sessionNotice} border border-[#e9e2d3] bg-[#fffdf8]`}>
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
      <LoginForm />
    </AuthLayout>
  );
}
