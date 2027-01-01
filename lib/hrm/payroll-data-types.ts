export type PayrollRunStatus = "draft" | "approved" | "paid";

export type PayrollEmployee = {
  id: string;
  employeeCode: string;
  fullName: string;
  status: string;
};

export type PayrollRunSummary = {
  id: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  currencyCode: string;
  status: PayrollRunStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PayrollEntryView = {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  grossPay: string;
  deductions: string;
  netPay: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PayrollWorkspaceData =
  | { ok: false; error: string }
  | {
      ok: true;
      runs: PayrollRunSummary[];
      employees: PayrollEmployee[];
    };

export type PayrollRunDetailData =
  | { ok: false; error: string }
  | {
      ok: true;
      run: PayrollRunSummary;
      entries: PayrollEntryView[];
      totals: {
        grossPay: string;
        deductions: string;
        netPay: string;
      };
    };
