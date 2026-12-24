import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { getHrmContext } from "@/lib/hrm/context";
import { getEmployeePermissions } from "@/lib/employees/permissions";
import { fetchEmployeeDirectoryData } from "@/lib/employees/queries";
import { getTodayIsoInTimezone } from "@/lib/employees/utils";
import { EmployeeManagementModule } from "@/components/employees/employee-management-module";

export const metadata: Metadata = {
  title: "Employees",
};

export const instant = false;

export default async function EmployeesPage() {
  await connection();

  const context = await getHrmContext();
  if (!context.ok) {
    if (context.reason === "unauthenticated") {
      redirect("/login");
    }
    return (
      <EmployeeStatusMessage
        title="Employee management unavailable"
        message={context.error}
      />
    );
  }

  const [directory, permissions] = await Promise.all([
    fetchEmployeeDirectoryData(context.supabase, context.organizationId),
    getEmployeePermissions(
      context.supabase,
      context.organizationId,
      context.canManage,
    ),
  ]);

  if (!directory.ok) {
    return (
      <EmployeeStatusMessage
        title={directory.title}
        message={directory.message}
      />
    );
  }

  const todayIso = getTodayIsoInTimezone(directory.timezone);

  return (
    <EmployeeManagementModule
      departments={directory.departments}
      designations={directory.designations}
      employees={directory.employees}
      hasExtendedProfileColumns={directory.hasExtendedProfileColumns}
      organizationName={context.organizationName}
      permissions={permissions}
      todayIso={todayIso}
    />
  );
}

function EmployeeStatusMessage({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <main className="mx-auto max-w-[960px] px-5 py-12 sm:px-8">
      <section className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0 text-amber-800" size={18} />
          <div>
            <h1 className="text-sm font-semibold text-amber-950">{title}</h1>
            <p className="mt-1 text-sm leading-6 text-amber-900">{message}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
