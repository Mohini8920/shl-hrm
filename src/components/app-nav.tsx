// "use client";

// import { useState } from "react";
// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import {
//   BriefcaseBusiness,
//   CalendarDays,
//   ChartNoAxesCombined,
//   ClipboardCheck,
//   FileText,
//   LayoutDashboard,
//   Menu,
//   Settings,
//   Tags,
//   UserRoundCheck,
//   UsersRound,
//   X,
// } from "lucide-react";

// const navigation = [
//   { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
//   { href: "/employees", label: "Employees", icon: UsersRound },
//   { href: "/documents", label: "Documents", icon: FileText },
//   { href: "/departments", label: "Departments", icon: BriefcaseBusiness },
//   { href: "/designations", label: "Designations", icon: Tags },
//   { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
//   { href: "/leaves", label: "Leave management", icon: CalendarDays },
//   { href: "/holidays", label: "Holiday calendar", icon: UserRoundCheck },
//   { href: "/tasks", label: "Task management", icon: ClipboardCheck, managerOnly: true },
//   {
//     href: "/performance",
//     label: "Performance management",
//     icon: ChartNoAxesCombined,
//     managerOnly: true,
//   },
//   { href: "/settings", label: "Settings", icon: Settings },
// ];

// export function AppNav({ canManage }: { canManage: boolean }) {
//   const pathname = usePathname();
//   const [mobileOpen, setMobileOpen] = useState(false);

//   const visibleItems = navigation.filter(({ managerOnly }) => canManage || !managerOnly);

//   return (
//     <>
//       <div className="flex items-center justify-end px-4 pb-3 md:hidden">
//         <button
//           aria-expanded={mobileOpen}
//           aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
//           className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e4e6ec] bg-white px-3 text-xs font-medium text-[#30333e] hover:bg-[#f6f7f9]"
//           onClick={() => setMobileOpen((prev) => !prev)}
//           type="button"
//         >
//           {mobileOpen ? <X size={15} /> : <Menu size={15} />}
//           {mobileOpen ? "Close menu" : "Menu"}
//         </button>
//       </div>

//       <nav
//         aria-label="HRM navigation"
//         className={`${mobileOpen ? "block" : "hidden"} space-y-1 px-3 pb-3 md:block md:flex-1 md:overflow-y-auto md:px-3`}
//       >
//         {visibleItems.map(({ href, label, icon: Icon }) => {
//           const isActive = pathname === href || pathname.startsWith(`${href}/`);
//           return (
//             <Link
//               aria-current={isActive ? "page" : undefined}
//               className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
//                 isActive
//                   ? "bg-[#f3f2ff] font-semibold text-[#514ed5]"
//                   : "font-medium text-[#646a78] hover:bg-[#f3f2ff] hover:text-[#514ed5]"
//               }`}
//               href={href}
//               key={href}
//               onClick={() => setMobileOpen(false)}
//             >
//               <Icon size={17} />
//               {label}
//             </Link>
//           );
//         })}
//       </nav>
//     </>
//   );
// }





"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  Building2,
  Tags,
  Clock,
  CalendarOff,
  CalendarDays,
  CheckSquare,
  TrendingUp,
  Settings,
  UserRound,
  Briefcase,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/lib/auth";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type NavSection = {
  heading: string;
  items: NavItem[];
};

const SIDEBAR_BY_ROLE: Record<UserRole, NavSection[]> = {
  admin: [
    {
      heading: "Overview",
      items: [
        {
          label: "Admin Dashboard",
          href: "/admin/dashboard",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      heading: "Organization",
      items: [
        { label: "Employees", href: "/employees", icon: Users },
        { label: "Departments", href: "/departments", icon: Building2 },
        { label: "Designations", href: "/designations", icon: Tags },
        { label: "Documents", href: "/documents", icon: FileText },
      ],
    },
    {
      heading: "Operations",
      items: [
        {
          label: "Performance",
          href: "/performance",
          icon: TrendingUp,
        },
        { label: "Tasks", href: "/tasks", icon: CheckSquare },
        { label: "Holidays", href: "/holidays", icon: CalendarDays },
      ],
    },
    {
      heading: "System",
      items: [
        { label: "Settings", href: "/settings", icon: Settings },
      ],
    },
  ],

  hr: [
    {
      heading: "HR Overview",
      items: [
        {
          label: "HR Dashboard",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      heading: "People & Hiring",
      items: [
        { label: "Employees", href: "/employees", icon: Users },
        {
          label: "Recruitment",
          href: "/recruitment",
          icon: Briefcase,
        },
        { label: "Documents", href: "/documents", icon: FileText },
      ],
    },
    {
      heading: "Time & Leaves",
      items: [
        { label: "Attendance", href: "/attendance", icon: Clock },
        {
          label: "Leave Management",
          href: "/leaves",
          icon: CalendarOff,
        },
        {
          label: "Holiday Calendar",
          href: "/holidays",
          icon: CalendarDays,
        },
      ],
    },
    {
      heading: "Reviews",
      items: [
        {
          label: "Performance",
          href: "/performance",
          icon: TrendingUp,
        },
      ],
    },
  ],

  employee: [
    {
      heading: "My Workspace",
      items: [
        {
          label: "My Dashboard",
          href: "/employee/dashboard",
          icon: LayoutDashboard,
        },
        {
          label: "My Profile",
          href: "/profile",
          icon: UserRound,
        },
      ],
    },
    {
      heading: "Time & Requests",
      items: [
        {
          label: "My Attendance",
          href: "/attendance",
          icon: Clock,
        },
        {
          label: "Leave Requests",
          href: "/leaves",
          icon: CalendarOff,
        },
        {
          label: "Holiday Calendar",
          href: "/holidays",
          icon: CalendarDays,
        },
      ],
    },
    {
      heading: "Work & Files",
      items: [
        {
          label: "My Tasks",
          href: "/tasks",
          icon: CheckSquare,
        },
        {
          label: "My Documents",
          href: "/documents",
          icon: FileText,
        },
      ],
    },
  ],
};

export function AppNav({
  canManage,
  role,
}: {
  canManage: boolean;
  role?: UserRole;
}) {
  const pathname = usePathname();

  const resolvedRole: UserRole =
    role ?? (canManage ? "hr" : "employee");

  const sections = SIDEBAR_BY_ROLE[resolvedRole];

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
      {sections.map((section) => (
        <div key={section.heading}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#9ca2b0]">
            {section.heading}
          </p>

          <div className="space-y-1">
            {section.items.map(({ label, href, icon: Icon }) => {
              const active =
                pathname === href ||
                pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[#f3f2ff] text-[#514ed5]"
                      : "text-[#646a78] hover:bg-[#f7f8fa] hover:text-[#252833]"
                  }`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
