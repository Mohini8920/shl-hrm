import Image from "next/image";
import Link from "next/link";
import shlLogo from "../../public/shl-logo.png";
import { LogOut, BriefcaseBusiness, ContactRound } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/login/actions";
import { AppNav } from "@/components/app-nav";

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
    <div className="min-h-screen md:flex">
      <aside className="border-b border-[#e7e8ee] bg-white md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#e7e8ee] bg-white p-1">
            <Image src={shlLogo} alt="SHL" className="h-auto w-full" priority />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-wide">SHL Management</p>
            <p className="max-w-40 truncate text-xs text-[#858a97]">HRM / {organization}</p>
          </div>
        </div>
        {gatewayEnabled && (
          <div className="grid grid-cols-2 gap-1 px-3 pb-3">
            <Link className="flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-[#646a78] transition hover:bg-[#f3f2ff] hover:text-[#514ed5]" href={`${gatewayOrigin}/crm/dashboard`}>
              <ContactRound size={14} /> CRM
            </Link>
            <Link aria-current="page" className="flex items-center justify-center gap-1.5 rounded-lg bg-[#f3f2ff] px-2 py-2 text-xs font-semibold text-[#514ed5]" href={`${gatewayOrigin}/hrm/dashboard`}>
              <BriefcaseBusiness size={14} /> HRM
            </Link>
          </div>
        )}
        {/* <AppNav canManage={canManage} /> */}
        <AppNav canManage={canManage} role={user.role} />
        <div className="border-t border-[#eceef2] p-4">
          <p className="truncate text-xs font-semibold text-[#292b29]">{user.name}</p>
          <p className="mt-1 truncate text-[11px] text-[#858a97]">
            {user.email} · {user.role === "admin" ? "Admin" : user.role === "hr" ? "HR" : "Employee"}
          </p>
          <form action={logoutAction} className="mt-3">
            <button className="inline-flex items-center gap-2 text-xs font-medium text-[#646a78] transition hover:text-[#b64038]" type="submit">
              <LogOut size={14} /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 md:ml-64">{children}</div>
    </div>
  );
}
