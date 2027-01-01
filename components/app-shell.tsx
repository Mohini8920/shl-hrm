import Link from "next/link";
import { Suspense } from "react";
import { LogOut, BriefcaseBusiness, ContactRound } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/login/actions";
import { WorkspaceNav } from "./workspace-nav";

export function AppShell({
  children,
  canManage,
  organization,
  user,
}: {
  children: React.ReactNode;
  canManage: boolean;
  organization: string;
  user: SessionUser;
}) {
  const gatewayOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN?.replace(/\/+$/, "");
  const gatewayEnabled =
    process.env.NEXT_PUBLIC_BASE_PATH === "/hrm" && Boolean(gatewayOrigin);

  return (
    <div className="hrm-workspace flex min-h-screen">
      <aside className="hrm-sidebar z-10 flex shrink-0 flex-col overflow-hidden">
        <div className="hrm-brand flex items-center gap-3 px-5 py-5">
          <span role="img" aria-label="SHL" className="hrm-mark"
            style={{ backgroundImage: `url("${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/shl-logo.png")` }} />
          <div>
            <p className="text-sm font-semibold tracking-wide text-[#f7f4e8]">SHL Management</p>
            <p className="max-w-40 truncate text-xs text-[#9ca9a5]">HRM / {organization}</p>
          </div>
        </div>
        {gatewayEnabled && (
          <div className="hrm-gateway grid grid-cols-2 gap-1 px-3 pb-3">
            <Link className="flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-[#a9b6b1] transition hover:bg-white/10 hover:text-[#f6d58a]" href={`${gatewayOrigin}/crm/dashboard`}>
              <ContactRound size={14} /> CRM
            </Link>
            <Link aria-current="page" className="flex items-center justify-center gap-1.5 rounded-lg bg-[#e8c779]/15 px-2 py-2 text-xs font-semibold text-[#f6d58a] ring-1 ring-[#e8c779]/30" href={`${gatewayOrigin}/hrm/dashboard`}>
              <BriefcaseBusiness size={14} /> HRM
            </Link>
          </div>
        )}
        <Suspense fallback={<div className="flex-1" />}>
          <WorkspaceNav canManage={canManage} />
        </Suspense>
        <div className="hrm-account border-t border-white/10 p-4">
          <p className="truncate text-xs font-semibold text-[#f7f4e8]">{user.name}</p>
          <p className="mt-1 truncate text-[11px] text-[#9ca9a5]">
            {user.email} · {user.role === "admin" ? "Admin" : user.role === "hr" ? "HR" : "Employee"}
          </p>
          <form action={logoutAction} className="mt-3">
            <button className="inline-flex items-center gap-2 text-xs font-medium text-[#a9b6b1] transition hover:text-[#ef9a8c]" type="submit" aria-label="Sign out" title="Sign out">
              <LogOut size={14} /> <span>Sign out</span>
            </button>
          </form>
        </div>
      </aside>
      <div className="hrm-content relative z-10 min-w-0 flex-1">{children}</div>
    </div>
  );
}
