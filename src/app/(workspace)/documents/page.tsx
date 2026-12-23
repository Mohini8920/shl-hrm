import type { Metadata } from "next";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { DocumentVault, type DocumentRow } from "@/components/document-vault";
import { getHrmContext } from "@/lib/hrm/context";

export const metadata: Metadata = { title: "Employee Documents" };
export const instant = false;

export default async function DocumentsPage() {
  await connection();
  const context = await getHrmContext();
  if (!context.ok) {
    return (
      <DocumentsMessage
        message={context.error}
        title="Documents access unavailable"
      />
    );
  }

  const [docsResult, employeesResult] = await Promise.all([
    context.supabase
      .from("employee_documents")
      .select(
        "id,employee_id,title,category,file_url,storage_path,mime_type,file_size,issue_date,expiry_date,verification_status,notes,created_at",
      )
      .eq("organization_id", context.organizationId)
      .order("created_at", { ascending: false })
      .limit(200),
    context.supabase
      .from("employees")
      .select("id,first_name,last_name,employee_code")
      .eq("organization_id", context.organizationId)
      .order("last_name"),
  ]);

  if (docsResult.error) {
    const missingTable =
      docsResult.error.code === "42P01" || docsResult.error.code === "PGRST205";
    if (!missingTable) {
      console.error("Could not load employee documents:", docsResult.error.message);
    }
    return (
      <DocumentsMessage
        message={
          missingTable
            ? "Apply supabase/migrations/20261210100000_create_employee_documents.sql in your Supabase SQL Editor to enable the Employee Document Vault."
            : "Check the employee_documents RLS policies and Supabase connection."
        }
        title={
          missingTable
            ? "Document vault migration required"
            : "Could not load employee documents"
        }
      />
    );
  }

  if (employeesResult.error) {
    console.error("Could not load employees for documents:", employeesResult.error.message);
    return (
      <DocumentsMessage
        message="Employee records could not be loaded for document assignment."
        title="Employee list unavailable"
      />
    );
  }

  const employeeList = employeesResult.data ?? [];
  const employeeMap = new Map(
    employeeList.map((emp) => [
      emp.id,
      {
        name: `${emp.first_name} ${emp.last_name}`.trim(),
        code: emp.employee_code,
      },
    ]),
  );

  const documents: DocumentRow[] = (docsResult.data ?? []).map((doc) => {
    const emp = employeeMap.get(doc.employee_id);
    return {
      ...doc,
      employee_name: emp?.name ?? "Employee",
      employee_code: emp?.code ?? "—",
    };
  });

  const employeeOptions = employeeList.map((emp) => ({
    value: emp.id,
    label: `${emp.first_name} ${emp.last_name} · ${emp.employee_code}`,
  }));

  return <DocumentVault documents={documents} employees={employeeOptions} />;
}

function DocumentsMessage({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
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
