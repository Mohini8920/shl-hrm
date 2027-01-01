"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import {
  CalendarDays, ClipboardCheck, LayoutDashboard, Settings, UsersRound,
  BriefcaseBusiness, Tags, UserRoundCheck, ChartNoAxesCombined, ListChecks,
} from "lucide-react";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/employees", label: "Employees", icon: UsersRound },
  { href: "/departments", label: "Departments", icon: BriefcaseBusiness },
  { href: "/designations", label: "Designations", icon: Tags },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/leaves", label: "Leave Management", icon: CalendarDays },
  { href: "/holidays", label: "Holiday Calendar", icon: UserRoundCheck },
  { href: "/tasks", label: "Tasks", icon: ListChecks, managerOnly: true },
  {
    href: "/performance",
    label: "Performance",
    icon: ChartNoAxesCombined,
    managerOnly: true,
  },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function WorkspaceNav({ canManage }: { canManage: boolean }) {
  const segment = useSelectedLayoutSegment();
  return (
    <nav aria-label="HRM navigation" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3">
      {navigation.filter(({ managerOnly }) => canManage || !managerOnly).map(({ href, label, icon: Icon }) => (
        <div key={href} className="contents">
          {href === "/dashboard" && <span className="hrm-nav-section hidden">Workspace</span>}
          {href === "/attendance" && <span className="hrm-nav-section hidden">Management</span>}
          <Link
            className="flex shrink-0 items-center"
            href={href}
            title={label}
            aria-label={label}
            aria-current={segment === href.slice(1) ? "page" : undefined}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        </div>
      ))}
    </nav>
  );
}
