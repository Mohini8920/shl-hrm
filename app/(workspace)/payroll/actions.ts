"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPayrollManagerContext } from "@/lib/hrm/payroll-context";
import { toMinorUnits } from "@/lib/hrm/payroll-money";

export type PayrollActionResult =
  | { ok: true; success: string; id?: string }
  | { ok: false; error: string };

const runIdSchema = z.string().uuid();
const amountSchema = z
  .string()
  .trim()
  .regex(/^\d{1,12}(?:\.\d{1,2})?$/, "Enter a non-negative amount with up to two decimals.");

const payrollRunSchema = z
  .object({
    periodStart: z.iso.date(),
    periodEnd: z.iso.date(),
    payDate: z.iso.date(),
    currencyCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
    notes: z.string().trim().max(2000).default(""),
  })
  .refine((value) => value.periodEnd >= value.periodStart, {
    path: ["periodEnd"],
    message: "Pay period end cannot be before its start.",
  });

const payrollEntrySchema = z
  .object({
    employeeId: z.string().uuid(),
    grossPay: amountSchema,
    deductions: amountSchema,
    notes: z.string().trim().max(1000).default(""),
  })
  .refine((value) => toMinorUnits(value.deductions) <= toMinorUnits(value.grossPay), {
    path: ["deductions"],
    message: "Deductions cannot exceed gross pay.",
  });

function validationError(error: z.ZodError): PayrollActionResult {
  return {
    ok: false,
    error: error.issues[0]?.message ?? "Check the payroll details.",
  };
}

function databaseError(
  error: { code?: string; message?: string } | null,
  fallback: string,
): PayrollActionResult {
  if (!error) return { ok: false, error: fallback };

  switch (error.code) {
    case "23505":
      return { ok: false, error: "That employee already has an entry in this payroll run." };
    case "23503":
      return { ok: false, error: "A selected employee or payroll run could not be found." };
    case "23514":
      if (error.message?.includes("currency cannot change")) {
        return {
          ok: false,
          error: "Currency cannot be changed after payroll entries are added.",
        };
      }
      return { ok: false, error: "The payroll details or requested status change are invalid." };
    case "42501":
      if (error.message?.includes("different manager")) {
        return {
          ok: false,
          error: "A different HR or Admin must approve this payroll run.",
        };
      }
      return { ok: false, error: "You do not have permission to perform this operation." };
    case "P0002":
      return { ok: false, error: "Payroll run not found." };
    default:
      console.error("Payroll database operation failed:", error.message);
      return { ok: false, error: fallback };
  }
}

async function findDraftRun(runId: string) {
  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { data: run, error } = await context.supabase
    .from("payroll_runs")
    .select("id,status")
    .eq("id", runId)
    .eq("organization_id", context.organizationId)
    .maybeSingle();

  if (error) {
    console.error("Payroll run lookup failed:", error.message);
    return { ok: false as const, error: "Unable to load the payroll run." };
  }
  if (!run) return { ok: false as const, error: "Payroll run not found." };
  if (run.status !== "draft") {
    return { ok: false as const, error: "Only draft payroll runs can be changed." };
  }

  return { ...context, ok: true as const, run };
}

async function verifyEmployee(context: Awaited<ReturnType<typeof getPayrollManagerContext>>, employeeId: string) {
  if (!context.ok) return { ok: false as const, error: context.error };

  const { data, error } = await context.supabase
    .from("employees")
    .select("id")
    .eq("id", employeeId)
    .eq("organization_id", context.organizationId)
    .maybeSingle();

  if (error) {
    console.error("Payroll employee lookup failed:", error.message);
    return { ok: false as const, error: "Unable to verify the selected employee." };
  }
  if (!data) {
    return { ok: false as const, error: "Select an employee from your organization." };
  }
  return { ok: true as const };
}

function refreshPayroll() {
  revalidatePath("/payroll");
  revalidatePath("/dashboard");
}

export async function createPayrollRun(input: unknown): Promise<PayrollActionResult> {
  const parsed = payrollRunSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { data, error } = await context.supabase
    .from("payroll_runs")
    .insert({
      organization_id: context.organizationId,
      period_start: parsed.data.periodStart,
      period_end: parsed.data.periodEnd,
      pay_date: parsed.data.payDate,
      currency_code: parsed.data.currencyCode,
      notes: parsed.data.notes,
    })
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Payroll run creation failed:", error?.message);
    return databaseError(error, "Unable to create the payroll draft.");
  }

  refreshPayroll();
  return { ok: true, success: "Payroll draft created.", id: data.id };
}

export async function updatePayrollRun(
  runId: string,
  input: unknown,
): Promise<PayrollActionResult> {
  if (!runIdSchema.safeParse(runId).success) {
    return { ok: false, error: "Invalid payroll run ID." };
  }
  const parsed = payrollRunSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { data, error } = await context.supabase
    .from("payroll_runs")
    .update({
      period_start: parsed.data.periodStart,
      period_end: parsed.data.periodEnd,
      pay_date: parsed.data.payDate,
      currency_code: parsed.data.currencyCode,
      notes: parsed.data.notes,
    })
    .eq("id", runId)
    .eq("organization_id", context.organizationId)
    .eq("status", "draft")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Payroll run update failed:", error?.message);
    return databaseError(error, "Only draft payroll runs can be updated.");
  }

  refreshPayroll();
  return { ok: true, success: "Payroll draft updated." };
}

export async function deletePayrollRun(runId: string): Promise<PayrollActionResult> {
  if (!runIdSchema.safeParse(runId).success) {
    return { ok: false, error: "Invalid payroll run ID." };
  }
  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { data, error } = await context.supabase
    .from("payroll_runs")
    .delete()
    .eq("id", runId)
    .eq("organization_id", context.organizationId)
    .eq("status", "draft")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Payroll run deletion failed:", error?.message);
    return databaseError(error, "Only draft payroll runs can be deleted.");
  }

  refreshPayroll();
  return { ok: true, success: "Payroll draft deleted." };
}

export async function addPayrollEntry(
  runId: string,
  input: unknown,
): Promise<PayrollActionResult> {
  if (!runIdSchema.safeParse(runId).success) {
    return { ok: false, error: "Invalid payroll run ID." };
  }
  const parsed = payrollEntrySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const run = await findDraftRun(runId);
  if (!run.ok) return run;
  const employee = await verifyEmployee(run, parsed.data.employeeId);
  if (!employee.ok) return employee;

  const { data, error } = await run.supabase
    .from("payroll_entries")
    .insert({
      organization_id: run.organizationId,
      run_id: runId,
      employee_id: parsed.data.employeeId,
      gross_pay: parsed.data.grossPay,
      deductions: parsed.data.deductions,
      notes: parsed.data.notes,
    })
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Payroll entry creation failed:", error?.message);
    return databaseError(error, "Unable to add this employee to the payroll draft.");
  }

  refreshPayroll();
  return { ok: true, success: "Employee added to the payroll draft.", id: data.id };
}

export async function updatePayrollEntry(
  entryId: string,
  input: unknown,
): Promise<PayrollActionResult> {
  if (!runIdSchema.safeParse(entryId).success) {
    return { ok: false, error: "Invalid payroll entry ID." };
  }
  const parsed = payrollEntrySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { data: entry, error: lookupError } = await context.supabase
    .from("payroll_entries")
    .select("run_id")
    .eq("id", entryId)
    .eq("organization_id", context.organizationId)
    .maybeSingle();
  if (lookupError || !entry) {
    console.error("Payroll entry lookup failed:", lookupError?.message);
    return { ok: false, error: "Payroll entry not found." };
  }

  const run = await findDraftRun(entry.run_id);
  if (!run.ok) return run;
  const employee = await verifyEmployee(run, parsed.data.employeeId);
  if (!employee.ok) return employee;

  const { data, error } = await context.supabase
    .from("payroll_entries")
    .update({
      employee_id: parsed.data.employeeId,
      gross_pay: parsed.data.grossPay,
      deductions: parsed.data.deductions,
      notes: parsed.data.notes,
    })
    .eq("id", entryId)
    .eq("organization_id", context.organizationId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Payroll entry update failed:", error?.message);
    return databaseError(error, "Only entries in draft payroll runs can be updated.");
  }

  refreshPayroll();
  return { ok: true, success: "Payroll entry updated." };
}

export async function deletePayrollEntry(entryId: string): Promise<PayrollActionResult> {
  if (!runIdSchema.safeParse(entryId).success) {
    return { ok: false, error: "Invalid payroll entry ID." };
  }
  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { data, error } = await context.supabase
    .from("payroll_entries")
    .delete()
    .eq("id", entryId)
    .eq("organization_id", context.organizationId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Payroll entry deletion failed:", error?.message);
    return databaseError(error, "Only entries in draft payroll runs can be deleted.");
  }

  refreshPayroll();
  return { ok: true, success: "Payroll entry deleted." };
}

async function transitionPayrollRun(
  runId: string,
  action: "approve" | "mark_paid",
): Promise<PayrollActionResult> {
  if (!runIdSchema.safeParse(runId).success) {
    return { ok: false, error: "Invalid payroll run ID." };
  }
  const context = await getPayrollManagerContext();
  if (!context.ok) return context;

  const { error } = await context.supabase.rpc("transition_hrm_payroll_run", {
    target_run_id: runId,
    requested_action: action,
  });
  if (error) {
    console.error("Payroll run transition failed:", error.message);
    return databaseError(error, "The payroll run could not be updated.");
  }

  refreshPayroll();
  return {
    ok: true,
    success: action === "approve" ? "Payroll run approved." : "Payroll run marked paid.",
  };
}

export async function approvePayrollRun(runId: string): Promise<PayrollActionResult> {
  return transitionPayrollRun(runId, "approve");
}

export async function markPayrollRunPaid(runId: string): Promise<PayrollActionResult> {
  return transitionPayrollRun(runId, "mark_paid");
}
