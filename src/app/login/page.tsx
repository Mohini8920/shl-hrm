import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-[#e7e8ee] bg-white p-8 shadow-[0_12px_48px_rgba(27,31,53,0.07)] sm:p-10">
        <div className="mb-7 flex size-12 items-center justify-center rounded-xl bg-[#f0efff] text-[#514ed5]">
          <Building2 size={23} />
        </div>
        <p className="text-sm font-semibold tracking-wide text-[#514ed5]">SOCIAL HOUSE LEARNING</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">HR Management</h1>
        <p className="mt-2 text-sm leading-6 text-[#747a87]">
          Sign in with your SHL Google account to continue.
        </p>
        {params.error && (
          <p className="my-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            Google sign-in could not be completed. Try again or ask an administrator to check the OAuth callback configuration.
          </p>
        )}
        {params.setup && (
          <p className="my-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Supabase credentials are missing or invalid. Configure the HRM environment before signing in.
          </p>
        )}
        <div className="mt-6">
          <LoginForm configured={Boolean(getSupabaseConfig())} />
        </div>
        <p className="mt-6 text-xs leading-5 text-[#898e9a]">
          HRM uses the shared SHL Supabase authentication and organization membership.
        </p>
      </section>
    </main>
  );
}
