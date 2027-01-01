import { z } from "zod";
import { getPayrollManagerContext } from "./payroll-context";
import { formatMinorUnits, toMinorUnits } from "./payroll-money";
import type {
  PayrollEmployee,
  PayrollEntryView,
  PayrollRunDetailData,
  PayrollRunSummary,
  PayrollWorkspaceData,
} from "./payroll-data-types";

export async function getPayrollWorkspaceData(): Promise<PayrollWorkspaceData> {
  const context = await getPayrollManagerContext();
  if (!context.ok) return { ok: false, error: context.error };

  const [runResult, employeeResult] = await Promise.all([
    context.supabase
      .from("payroll_runs")
      .select("id,period_start,period_end,pay_date,currency_code,status,notes,created_at,updated_at")
      .eq("organization_id", context.organizationId)
      .order("period_start", { ascending: false })
      .limit(100),
    context.supabase
      .from("employees")
      .select("id,employee_code,first_name,last_name,status")
      .eq("organization_id", context.organizationId)
      .order("last_name"),
  ]);

  if (runResult.error) {
    console.error("Payroll runs could not be loaded:", runResult.error.message);
    return { ok: false, error: "Unable to load payroll runs." };
  }
  if (employeeResult.error) {
    console.error("Payroll employees could not be loaded:", employeeResult.error.message);
    return { ok: false, error: "Unable to load employees." };
  }

  const runs: PayrollRunSummary[] = (runResult.data ?? []).map((row) => ({
    id: row.id,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    payDate: row.pay_date,
    currencyCode: row.currency_code,
    status: row.status as PayrollRunSummary["status"],
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  const employees: PayrollEmployee[] = (employeeResult.data ?? []).map((row) => ({
    id: row.id,
    employeeCode: row.employee_code,
    fullName: `${row.first_name} ${row.last_name}`.trim(),
    status: row.status,
  }));

  return { ok: true, runs, employees };
}

export async function getPayrollRunDetail(
  runId: string,
): Promise<PayrollRunDetailData> {
  if (!z.string().uuid().safeParse(runId).success) {
    return { ok: false, error: "Invalid payroll run ID." };
  }

  const context = await getPayrollManagerContext();
  if (!context.ok) return { ok: false, error: context.error };

  const [runResult, entryResult] = await Promise.all([
    context.supabase
      .from("payroll_runs")
      .select("id,period_start,period_end,pay_date,currency_code,status,notes,created_at,updated_at")
      .eq("id", runId)
      .eq("organization_id", context.organizationId)
      .maybeSingle(),
    context.supabase
      .from("payroll_entries")
      .select("id,employee_id,gross_pay,deductions,net_pay,notes,created_at,updated_at")
      .eq("run_id", runId)
      .eq("organization_id", context.organizationId)
      .order("created_at"),
  ]);

  if (runResult.error) {
    console.error("Payroll run detail could not be loaded:", runResult.error.message);
    return { ok: false, error: "Unable to load the payroll run." };
  }
  if (!runResult.data) return { ok: false, error: "Payroll run not found." };
  if (entryResult.error) {
    console.error("Payroll entries could not be loaded:", entryResult.error.message);
    return { ok: false, error: "Unable to load payroll entries." };
  }

  const employeeIds = [...new Set((entryResult.data ?? []).map((entry) => entry.employee_id))];
  const employeeResult = employeeIds.length
    ? await context.supabase
        .from("employees")
        .select("id,employee_code,first_name,last_name")
        .eq("organization_id", context.organizationId)
        .in("id", employeeIds)
    : { data: [], error: null };

  if (employeeResult.error) {
    console.error("Payroll entry employee names could not be loaded:", employeeResult.error.message);
    return { ok: false, error: "Unable to load employee details." };
  }

  const employees = new Map(
    (employeeResult.data ?? []).map((employee) => [
      employee.id,
      {
        code: employee.employee_code,
        name: `${employee.first_name} ${employee.last_name}`.trim(),
      },
    ]),
  );

  const run = runResult.data;
  const summary: PayrollRunSummary = {
    id: run.id,
    periodStart: run.period_start,
    periodEnd: run.period_end,
    payDate: run.pay_date,
    currencyCode: run.currency_code,
    status: run.status as PayrollRunSummary["status"],
    notes: run.notes,
    createdAt: run.created_at,
    updatedAt: run.updated_at,
  };

  const entries: PayrollEntryView[] = (entryResult.data ?? []).map((entry) => {
    const employee = employees.get(entry.employee_id);
    return {
      id: entry.id,
      employeeId: entry.employee_id,
      employeeCode: employee?.code ?? "—",
      employeeName: employee?.name ?? "Unknown employee",
      grossPay: String(entry.gross_pay),
      deductions: String(entry.deductions),
      netPay: String(entry.net_pay),
      notes: entry.notes,
      createdAt: entry.created_at,
      updatedAt: entry.updated_at,
    };
  });

  const totals = entries.reduce(
    (sum, entry) => ({
      grossPay: sum.grossPay + toMinorUnits(entry.grossPay),
      deductions: sum.deductions + toMinorUnits(entry.deductions),
      netPay: sum.netPay + toMinorUnits(entry.netPay),
    }),
    { grossPay: BigInt(0), deductions: BigInt(0), netPay: BigInt(0) },
  );

  return {
    ok: true,
    run: summary,
    entries,
    totals: {
      grossPay: formatMinorUnits(totals.grossPay),
      deductions: formatMinorUnits(totals.deductions),
      netPay: formatMinorUnits(totals.netPay),
    },
  };
}
