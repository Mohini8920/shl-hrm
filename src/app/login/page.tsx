import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { connection } from "next/server";
import { getSession, getRoleHomePath } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { InteractiveBackground } from "./interactive-background";

export const instant = false;

export default async function LoginPage() {
  await connection();
  const session = await getSession();

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f5fb] px-5 py-12 text-[#252833]">
      {/* Live Interactive Graph Background with SHL Word Nodes */}
      <InteractiveBackground />

      {/* Centered Frosted-Glass Login Card */}
      <div className="animate-fade-up relative z-10 w-full max-w-md">
        <section className="rounded-3xl border border-white/90 bg-white/85 p-7 shadow-[0_20px_50px_-15px_rgba(37,40,51,0.14)] backdrop-blur-xl ring-1 ring-[#e7e8ee]/80 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#514ed5] to-[#3936b5] text-sm font-bold tracking-tight text-white shadow-sm shadow-[#514ed5]/30">
                SHL
              </span>
              <div>
                <p className="text-[11px] font-bold tracking-widest text-[#514ed5]">
                  SOCIAL HOUSE LEARNING
                </p>
                <p className="text-[11px] font-medium text-[#747a87]">
                  HRM & Operations Workspace
                </p>
              </div>
            </div>

            <a
              href="https://www.socialhouselearning.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[#e7e8ee] bg-[#f7f8fa]/90 px-2.5 py-1 text-[11px] font-semibold text-[#646a78] transition hover:border-[#514ed5]/30 hover:text-[#514ed5]"
            >
              Website
              <ArrowUpRight size={12} />
            </a>
          </div>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[#252833]">
            Welcome to SHL dashboard
          </h1>
          <p className="mt-1.5 text-sm text-[#747a87]">
            Select your portal role and enter your credentials.
          </p>

          {session && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#514ed5]/20 bg-[#f0efff]/85 px-3.5 py-2.5 text-xs">
              <span className="text-[#646a78]">
                Currently signed in as{" "}
                <strong className="uppercase text-[#252833]">
                  {session.role}
                </strong>
              </span>
              <Link
                href={getRoleHomePath(session.role)}
                className="shrink-0 font-semibold text-[#514ed5] hover:underline"
              >
                Return to workspace →
              </Link>
            </div>
          )}

          <LoginForm />
        </section>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#747a87]">
          <ShieldCheck size={14} className="text-[#514ed5]" />
          <span>
            A Movement, Not An Institute · Role-Protected Portal
          </span>
        </p>
      </div>
    </main>
  );
}