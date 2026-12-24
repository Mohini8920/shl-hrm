import {
  EMPLOYEE_STATUS_META,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_TYPES,
  type EmployeeRecord,
  type EmploymentType,
} from "./types";

const AVATAR_PALETTES = [
  "from-indigo-500 to-violet-600 text-white",
  "from-sky-500 to-blue-600 text-white",
  "from-emerald-500 to-teal-600 text-white",
  "from-amber-500 to-orange-600 text-white",
  "from-rose-500 to-pink-600 text-white",
  "from-cyan-500 to-indigo-600 text-white",
  "from-fuchsia-500 to-purple-600 text-white",
  "from-slate-600 to-slate-800 text-white",
] as const;

export function getEmployeeInitials(firstName: string, lastName: string): string {
  const f = firstName.trim().charAt(0).toUpperCase();
  const l = lastName.trim().charAt(0).toUpperCase();
  return `${f}${l}` || "EM";
}

export function getAvatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

export function getTodayIsoInTimezone(timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to UTC ISO date
  }
  return new Date().toISOString().slice(0, 10);
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats a YYYY-MM-DD date string without timezone conversion shifts.
 */
export function formatDateOnly(isoDate: string | null | undefined): string {
  if (!isoDate) return "Not set";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number.parseInt(match[1], 10);
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  const monthLabel = MONTH_SHORT[monthIdx];
  if (!monthLabel || Number.isNaN(day) || Number.isNaN(year)) return isoDate;
  return `${day} ${monthLabel} ${year}`;
}

export function formatRelativeTimestamp(isoTimestamp: string): string {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return "Recently";
  const diffMs = Date.now() - parsed;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDateOnly(isoTimestamp.slice(0, 10));
}

export function calculateTenureLabel(
  hireDate: string | null,
  todayIso: string,
): string {
  if (!hireDate) return "—";
  const hMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(hireDate);
  const tMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(todayIso);
  if (!hMatch || !tMatch) return "—";

  const startYear = Number(hMatch[1]);
  const startMonth = Number(hMatch[2]);
  const startDay = Number(hMatch[3]);
  const todayYear = Number(tMatch[1]);
  const todayMonth = Number(tMatch[2]);
  const todayDay = Number(tMatch[3]);

  const startUtc = Date.UTC(startYear, startMonth - 1, startDay);
  const todayUtc = Date.UTC(todayYear, todayMonth - 1, todayDay);

  const diffDays = Math.floor((todayUtc - startUtc) / 86_400_000);
  if (diffDays < 0) return `Starts in ${Math.abs(diffDays)}d`;
  if (diffDays === 0) return "Joined today";
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? "" : "s"}`;

  let totalMonths = (todayYear - startYear) * 12 + (todayMonth - startMonth);
  if (todayDay < startDay) {
    totalMonths -= 1;
  }
  totalMonths = Math.max(1, totalMonths);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years === 0) return `${months} mo`;
  if (months === 0) return `${years} yr${years === 1 ? "" : "s"}`;
  return `${years}y ${months}m`;
}

export interface EmployeeDashboardMetrics {
  total: number;
  active: number;
  interns: number;
  onLeave: number;
  recentlyAdded: number;
  departmentBreakdown: Array<{ name: string; count: number; percent: number }>;
  employmentTypeBreakdown: Array<{
    type: EmploymentType;
    label: string;
    count: number;
    percent: number;
    barColor: string;
  }>;
  recentEmployees: EmployeeRecord[];
}

export function computeEmployeeDashboardMetrics(
  employees: EmployeeRecord[],
  nowMs: number = Date.now(),
): EmployeeDashboardMetrics {
  const total = employees.length;
  const active = employees.filter((e) => e.status === "active").length;
  const interns = employees.filter((e) => e.employment_type === "intern").length;
  const onLeave = employees.filter((e) => e.status === "on_leave").length;

  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const recentlyAdded = employees.filter((e) => {
    const createdMs = Date.parse(e.created_at);
    return !Number.isNaN(createdMs) && nowMs - createdMs <= thirtyDaysMs;
  }).length;

  const deptCounts = new Map<string, number>();
  for (const emp of employees) {
    const label = emp.department_name || "Unassigned";
    deptCounts.set(label, (deptCounts.get(label) ?? 0) + 1);
  }
  const departmentBreakdown = [...deptCounts.entries()]
    .map(([name, count]) => ({
      name,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 6);

  const employmentTypeBreakdown = EMPLOYMENT_TYPES.map((type) => {
    const count = employees.filter((e) => e.employment_type === type).length;
    const meta = EMPLOYMENT_TYPE_META[type];
    return {
      type,
      label: meta.label,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
      barColor: meta.barColor,
    };
  });

  const recentEmployees = [...employees]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 5);

  return {
    total,
    active,
    interns,
    onLeave,
    recentlyAdded,
    departmentBreakdown,
    employmentTypeBreakdown,
    recentEmployees,
  };
}

function escapeCsvCell(value: string | null | undefined): string {
  const safe = (value ?? "").replace(/\r?\n/g, " ");
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildEmployeesCsv(employees: EmployeeRecord[]): string {
  const headers = [
    "Employee ID",
    "Full Name",
    "Email",
    "Phone",
    "Department",
    "Designation",
    "Employment Type",
    "Status",
    "Joining Date",
    "Reporting Manager",
    "Work Location",
    "Address",
  ];

  const rows = employees.map((emp) => [
    emp.employee_code,
    emp.full_name,
    emp.email ?? "",
    emp.phone ?? "",
    emp.department_name ?? "",
    emp.designation_title ?? "",
    EMPLOYMENT_TYPE_META[emp.employment_type].label,
    EMPLOYEE_STATUS_META[emp.status].label,
    emp.hire_date ?? "",
    emp.manager_name ?? "",
    emp.work_location ?? "",
    emp.address ?? "",
  ]);

  return [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\n");
}
