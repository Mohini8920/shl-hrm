export type LeaveTypeKey = "personal" | "sick" | "annual" | "unpaid" | "other";
export type LeaveDurationType = "full_day" | "half_day";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export const LEAVE_TYPE_OPTIONS: {
  value: Exclude<LeaveTypeKey, "other">;
  label: string;
  allocation: number | null;
}[] = [
  { value: "personal", label: "Casual Leave", allocation: 6 },
  { value: "sick", label: "Sick Leave", allocation: 6 },
  { value: "annual", label: "Earned Leave", allocation: 12 },
  { value: "unpaid", label: "Unpaid Leave", allocation: null },
];

export const TOTAL_ANNUAL_ALLOCATION = 24; // 6 Casual + 6 Sick + 12 Earned

export const LEAVE_TYPE_LABELS: Record<string, string> = {
  personal: "Casual",
  sick: "Sick",
  annual: "Earned",
  unpaid: "Unpaid",
  other: "Other",
};

export const LEAVE_TYPE_LIMITS: Record<string, number | null> = {
  personal: 6,
  sick: 6,
  annual: 12,
  unpaid: null,
  other: null,
};

export function calculateLeaveDays(
  startDate: string,
  endDate: string,
  durationType: LeaveDurationType = "full_day",
): number {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate.slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${endDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  if (durationType === "half_day") {
    return startDate.slice(0, 10) === endDate.slice(0, 10) ? 0.5 : 0;
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays + 1;
}

export function getLeaveYearRange(
  startMonth: number,
  referenceDate = new Date(),
): { start: string; end: string; label: string } {
  const monthIndex = Math.max(1, Math.min(12, startMonth)) - 1;
  const year = referenceDate.getUTCFullYear();
  const currentMonth = referenceDate.getUTCMonth();
  const startYear = currentMonth >= monthIndex ? year : year - 1;
  const start = new Date(Date.UTC(startYear, monthIndex, 1));
  const end = new Date(Date.UTC(startYear + 1, monthIndex, 0));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const label =
    monthIndex === 0 ? `${startYear}` : `${startYear}–${String(startYear + 1).slice(-2)}`;
  return { start: fmt(start), end: fmt(end), label };
}
