
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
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
  ArrowUpRight,
} from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";
import { getRoleHomePath } from "@/lib/auth";

type DeptStat = {
  name: string;
  count: number;
};

type AdminContext = Extract<
  Awaited<ReturnType<typeof getHrmContext>>,
  { ok: true }
>;

type AdminSupabase = AdminContext["supabase"];

async function getAdminStats(
  supabase: AdminSupabase,
  organizationId: string,
) {
  // Accept a query result instead of an untyped query-builder callback.
  const safeCount = async (
    query: PromiseLike<{
      count: number | null;
      error: { message: string } | null;
    }>,
  ): Promise<number | null> => {
    try {
      const { count, error } = await query;

      if (error) return null;

      return count ?? 0;
    } catch {
      return null;
    }
  };

  const [
    employees,
    departments,
    documents,
    openTasks,
    pendingLeaves,
    holidays,
  ] = await Promise.all([
    safeCount(
      supabase
        .from("employees")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId),
    ),

    safeCount(
      supabase
        .from("departments")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId),
    ),

    safeCount(
      supabase
        .from("employee_documents")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId),
    ),

    safeCount(
      supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .neq("status", "done"),
    ),

    safeCount(
      supabase
        .from("leave_requests")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("status", "pending"),
    ),

    safeCount(
      supabase
        .from("holidays")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId),
    ),
  ]);

  let deptBreakdown: DeptStat[] = [];

  try {
    const { data, error } = await supabase
      .from("employees")
      .select("department:departments(name)")
      .eq("organization_id", organizationId);

    if (error) {
      throw error;
    }

    const tally = new Map<string, number>();

    for (const row of data ?? []) {
      const dept = Array.isArray(row.department)
        ? row.department[0]
        : row.department;

      const label =
        (dept as { name?: string } | null)?.name || "Unassigned";

      tally.set(label, (tally.get(label) ?? 0) + 1);
    }

    deptBreakdown = Array.from(tally.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  } catch {
    deptBreakdown = [];
  }

  return {
    employees,
    departments,
    documents,
    openTasks,
    pendingLeaves,
    holidays,
    deptBreakdown,
  };
}

function AdminStatsSkeleton() {
  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-[#e7e8ee] bg-white p-5"
          />
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="h-56 animate-pulse rounded-xl border border-[#e7e8ee] bg-white p-6 lg:col-span-2" />
        <div className="h-56 animate-pulse rounded-xl border border-[#e7e8ee] bg-white p-6" />
      </section>
    </>
  );
}

async function AdminStatsSection() {
  await connection();

  const context = await getHrmContext();

  if (!context.ok) {
    redirect("/login");
  }

  if (context.session.role !== "admin") {
    redirect(
      getRoleHomePath(
        context.session.role,
        context.session.email,
      ),
    );
  }

  const stats = await getAdminStats(
    context.supabase,
    context.organizationId,
  );

  const maxDeptCount = Math.max(
    1,
    ...stats.deptBreakdown.map((d) => d.count),
  );

  const kpis = [
    {
      label: "Total employees",
      value: stats.employees,
      icon: Users,
      href: "/employees",
    },
    {
      label: "Departments",
      value: stats.departments,
      icon: Building2,
      href: "/departments",
    },
    {
      label: "Pending leaves",
      value: stats.pendingLeaves,
      icon: CalendarOff,
      href: "/leaves",
    },
    {
      label: "Open tasks",
      value: stats.openTasks,
      icon: CheckSquare,
      href: "/tasks",
    },
  ];

  return (
    <>
      {/* KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            href={href}
            className="rounded-xl border border-[#e7e8ee] bg-white p-5 transition hover:border-[#514ed5]/50"
          >
            <div className="flex items-center justify-between text-[#747a87]">
              <span className="text-xs font-medium">{label}</span>
              <Icon size={16} className="text-[#514ed5]" />
            </div>

            <p className="mt-3 text-3xl font-semibold tabular-nums text-[#252833]">
              {value === null ? "—" : value}
            </p>
          </Link>
        ))}
      </section>

      {/* Statistical Breakdown */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e7e8ee] bg-white p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#252833]">
              Headcount by department
            </h2>

            <span className="text-xs text-[#858a97]">
              Live Supabase snapshot
            </span>
          </div>

          {stats.deptBreakdown.length === 0 ? (
            <p className="mt-6 text-sm text-[#747a87]">
              No department breakdown available yet (check employees /
              departments tables or RLS).
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {stats.deptBreakdown.map((dept) => {
                const pct = Math.round(
                  (dept.count / maxDeptCount) * 100,
                );

                return (
                  <div key={dept.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#252833]">
                        {dept.name}
                      </span>

                      <span className="tabular-nums text-[#747a87]">
                        {dept.count}
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f1f2f6]">
                      <div
                        className="h-full rounded-full bg-[#514ed5]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#e7e8ee] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#252833]">
            Compliance & calendar
          </h2>

          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex items-center justify-between border-b border-[#f1f2f6] pb-3">
              <dt className="text-[#747a87]">
                Documents on file
              </dt>

              <dd className="font-semibold tabular-nums text-[#252833]">
                {stats.documents ?? "—"}
              </dd>
            </div>

            <div className="flex items-center justify-between border-b border-[#f1f2f6] pb-3">
              <dt className="text-[#747a87]">
                Scheduled holidays
              </dt>

              <dd className="font-semibold tabular-nums text-[#252833]">
                {stats.holidays ?? "—"}
              </dd>
            </div>

            <div className="flex items-center justify-between">
              <dt className="text-[#747a87]">
                Active role
              </dt>

              <dd className="rounded-md bg-[#f3f2ff] px-2 py-0.5 text-xs font-semibold text-[#514ed5]">
                Admin
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}

const modules = [
  {
    title: "Employees",
    desc: "Directory, profiles, onboarding & roles",
    href: "/employees",
    icon: Users,
  },
  {
    title: "Documents",
    desc: "Policies, contracts & employee files",
    href: "/documents",
    icon: FileText,
  },
  {
    title: "Departments",
    desc: "Org units & reporting lines",
    href: "/departments",
    icon: Building2,
  },
  {
    title: "Designations",
    desc: "Titles, bands & job grades",
    href: "/designations",
    icon: Tags,
  },
  {
    title: "Attendance",
    desc: "Daily check-ins, shifts & anomalies",
    href: "/attendance",
    icon: Clock,
  },
  {
    title: "Leave management",
    desc: "Approvals, balances & accruals",
    href: "/leaves",
    icon: CalendarOff,
  },
  {
    title: "Holiday calendar",
    desc: "Company & regional observances",
    href: "/holidays",
    icon: CalendarDays,
  },
  {
    title: "Task management",
    desc: "Sprint assignments & SLA tracking",
    href: "/tasks",
    icon: CheckSquare,
  },
  {
    title: "Performance",
    desc: "Reviews, OKRs & feedback cycles",
    href: "/performance",
    icon: TrendingUp,
  },
  {
    title: "Settings",
    desc: "Org config, auth & integrations",
    href: "/settings",
    icon: Settings,
  },
];

export default function AdminOverviewPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e7e8ee] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#514ed5]">
            Admin Overview
          </p>

          <h1 className="mt-1 text-2xl font-semibold text-[#252833]">
            Social House Learning
          </h1>

          <p className="mt-1 text-sm text-[#747a87]">
            Organization health metrics and direct navigation across HRM
            modules.
          </p>
        </div>

        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e8ee] bg-white px-3.5 py-2 text-xs font-semibold text-[#252833] transition hover:border-[#514ed5] hover:text-[#514ed5]"
        >
          Executive dashboard <ArrowUpRight size={14} />
        </Link>
      </header>

      <Suspense fallback={<AdminStatsSkeleton />}>
        <AdminStatsSection />
      </Suspense>

      {/* Workspace Modules */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#252833]">
          Workspace modules
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(({ title, desc, href, icon: Icon }) => (
            <Link
              key={title}
              href={href}
              className="group flex items-start justify-between rounded-xl border border-[#e7e8ee] bg-white p-4 transition hover:border-[#514ed5]/50"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f3f2ff] text-[#514ed5]">
                  <Icon size={16} />
                </span>

                <div>
                  <p className="text-sm font-semibold text-[#252833] group-hover:text-[#514ed5]">
                    {title}
                  </p>

                  <p className="mt-0.5 text-xs text-[#747a87]">
                    {desc}
                  </p>
                </div>
              </div>

              <ArrowUpRight
                size={15}
                className="mt-1 text-[#9ca2b0] transition group-hover:text-[#514ed5]"
              />
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
