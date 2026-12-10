import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getHrmContext } from "@/lib/hrm/context";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const context = await getHrmContext();
  if (!context.ok) {
    return <AccessMessage title="HRM workspace unavailable" message={context.error} />;
  }

  return (
    <AppShell organization={context.organizationName}>
      {children}
    </AppShell>
  );
}

function AccessMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="max-w-xl rounded-2xl border border-[#e7e8ee] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-widest text-[#514ed5]">SOCIAL HOUSE LEARNING · HRM</p>
        <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-[#747a87]">{message}</p>
      </section>
    </main>
  );
}