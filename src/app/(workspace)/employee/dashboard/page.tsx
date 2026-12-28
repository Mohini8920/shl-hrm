import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { FileText, CalendarDays, UserRound } from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";

function EmployeeDashboardSkeleton() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-widest text-[#514ed5]">EMPLOYEE PORTAL</p>
        <div className="h-8 w-56 animate-pulse rounded-lg bg-[#e7e8ee]" />
        <div className="h-4 w-80 animate-pulse rounded bg-[#e7e8ee]" />
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-2xl border border-[#e7e8ee] bg-white p-5 shadow-xs"
          />
        ))}
      </section>
    </>
  );
}

async function EmployeeDashboardContent() {
  await connection();

  const context = await getHrmContext();
  if (!context.ok) redirect("/login");

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-xs font-semibold tracking-widest text-[#514ed5]">EMPLOYEE PORTAL</p>
        <h1 className="text-2xl font-semibold text-[#252833]">
          Welcome, {context.session.name}
        </h1>
        <p className="text-sm text-[#747a87]">
          Access your records, documents, and upcoming holidays at {context.organizationName}.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/documents"
          className="group rounded-2xl border border-[#e7e8ee] bg-white p-5 shadow-xs transition hover:border-[#514ed5]/40 hover:shadow-sm"
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#f3f2ff] text-[#514ed5]">
            <FileText size={18} />
          </div>
          <h2 className="mt-4 text-sm font-semibold text-[#252833] group-hover:text-[#514ed5]">
            My Documents
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#747a87]">
            View and upload your onboarding and HR documents.
          </p>
        </Link>

        <Link
          href="/holidays"
          className="group rounded-2xl border border-[#e7e8ee] bg-white p-5 shadow-xs transition hover:border-[#514ed5]/40 hover:shadow-sm"
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#f3f2ff] text-[#514ed5]">
            <CalendarDays size={18} />
          </div>
          <h2 className="mt-4 text-sm font-semibold text-[#252833] group-hover:text-[#514ed5]">
            Holiday Calendar
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#747a87]">
            Check upcoming company holidays and time off.
          </p>
        </Link>

        <div className="rounded-2xl border border-[#e7e8ee] bg-white p-5 shadow-xs">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#f3f2ff] text-[#514ed5]">
            <UserRound size={18} />
          </div>
          <h2 className="mt-4 text-sm font-semibold text-[#252833]">Account</h2>
          <p className="mt-1 truncate text-xs text-[#747a87]">{context.session.email}</p>
          <p className="mt-1 text-[11px] font-medium capitalize text-[#514ed5]">
            Role: {context.session.role}
          </p>
        </div>
      </section>
    </>
  );
}

export default function EmployeeDashboardPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6 md:p-8">
      <Suspense fallback={<EmployeeDashboardSkeleton />}>
        <EmployeeDashboardContent />
      </Suspense>
    </main>
  );
}