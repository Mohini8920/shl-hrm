"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Menu,
  Settings,
  Tags,
  UserRoundCheck,
  UsersRound,
  X,
} from "lucide-react";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/employees", label: "Employees", icon: UsersRound },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/departments", label: "Departments", icon: BriefcaseBusiness },
  { href: "/designations", label: "Designations", icon: Tags },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/leaves", label: "Leave management", icon: CalendarDays },
  { href: "/holidays", label: "Holiday calendar", icon: UserRoundCheck },
  { href: "/tasks", label: "Task management", icon: ClipboardCheck, managerOnly: true },
  {
    href: "/performance",
    label: "Performance management",
    icon: ChartNoAxesCombined,
    managerOnly: true,
  },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav({ canManage }: { canManage: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = navigation.filter(({ managerOnly }) => canManage || !managerOnly);

  return (
    <>
      <div className="flex items-center justify-end px-4 pb-3 md:hidden">
        <button
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e4e6ec] bg-white px-3 text-xs font-medium text-[#30333e] hover:bg-[#f6f7f9]"
          onClick={() => setMobileOpen((prev) => !prev)}
          type="button"
        >
          {mobileOpen ? <X size={15} /> : <Menu size={15} />}
          {mobileOpen ? "Close menu" : "Menu"}
        </button>
      </div>

      <nav
        aria-label="HRM navigation"
        className={`${mobileOpen ? "block" : "hidden"} space-y-1 px-3 pb-3 md:block md:flex-1 md:overflow-y-auto md:px-3`}
      >
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                isActive
                  ? "bg-[#f3f2ff] font-semibold text-[#514ed5]"
                  : "font-medium text-[#646a78] hover:bg-[#f3f2ff] hover:text-[#514ed5]"
              }`}
              href={href}
              key={href}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
