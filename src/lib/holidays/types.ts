export const HOLIDAY_CATEGORIES = [
  "national",
  "festival",
  "religious",
  "company",
  "optional",
] as const;

export type HolidayCategory = (typeof HOLIDAY_CATEGORIES)[number];

export const HOLIDAY_POLICY_TYPES = [
  "national_gazetted",
  "restricted_optional",
  "company_declared",
  "regional",
] as const;

export type HolidayPolicyType = (typeof HOLIDAY_POLICY_TYPES)[number];

export interface HolidayRecord {
  id: string;
  organization_id: string;
  name: string;
  holiday_date: string; // YYYY-MM-DD
  category: HolidayCategory;
  holiday_type: HolidayPolicyType;
  description: string | null;
  region: string | null;
  is_recurring: boolean;
  is_half_day: boolean;
  is_official: boolean;
  created_at: string;
  updated_at: string;
}

export interface HolidayOccurrence {
  holiday: HolidayRecord;
  occurrenceDate: string; // YYYY-MM-DD
  isProjectedRecurrence: boolean;
  adjustedForNonLeapYear: boolean;
}

export interface UpcomingHolidayItem extends HolidayOccurrence {
  daysRemaining: number;
}

export interface CalendarCell {
  isoDate: string;
  year: number;
  month: number; // 1-12
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  temporalStatus: "past" | "today" | "upcoming";
}

export interface LongWeekendItem {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalDays: number;
  daysUntilStart: number;
  holidays: HolidayOccurrence[];
}

export type HolidayPermissionMode =
  | "authenticated-admin"
  | "authenticated-employee"
  | "public-workspace";

export interface HolidayPermissions {
  canManage: boolean;
  mode: HolidayPermissionMode;
}

export type HolidayFormFieldName =
  | "name"
  | "holiday_date"
  | "category"
  | "holiday_type"
  | "description"
  | "region"
  | "is_recurring"
  | "is_half_day"
  | "is_official";

export interface HolidayActionState {
  error?: string;
  fieldErrors?: Partial<Record<HolidayFormFieldName, string>>;
  success?: string;
  holiday?: HolidayRecord;
  deletedId?: string;
  holidays?: HolidayRecord[];
  addedCount?: number;
  timestamp?: number;
}

export interface CategoryMeta {
  value: HolidayCategory;
  label: string;
  fullLabel: string;
  badgeClass: string;
  pillClass: string;
  dotClass: string;
  barClass: string;
  accentGradient: string;
  iconBgClass: string;
}

export const HOLIDAY_CATEGORY_META: Record<HolidayCategory, CategoryMeta> = {
  national: {
    value: "national",
    label: "National",
    fullLabel: "National Holiday",
    badgeClass:
      "border border-indigo-400/30 bg-gradient-to-r from-indigo-500/12 to-blue-500/12 text-indigo-800",
    pillClass:
      "border border-indigo-400/25 bg-gradient-to-r from-indigo-500/12 to-blue-500/10 text-indigo-950 hover:from-indigo-500/20 hover:to-blue-500/18",
    dotClass: "bg-indigo-500",
    barClass: "bg-gradient-to-r from-indigo-500 to-blue-500",
    accentGradient: "from-indigo-500/14 via-blue-400/8 to-violet-300/5",
    iconBgClass: "bg-indigo-500/12 text-indigo-700 border-indigo-400/25",
  },
  festival: {
    value: "festival",
    label: "Festival",
    fullLabel: "Festival",
    badgeClass:
      "border border-orange-400/30 bg-gradient-to-r from-orange-500/12 to-rose-400/12 text-orange-900",
    pillClass:
      "border border-orange-400/25 bg-gradient-to-r from-orange-500/12 to-rose-400/10 text-orange-950 hover:from-orange-500/20 hover:to-rose-400/18",
    dotClass: "bg-orange-500",
    barClass: "bg-gradient-to-r from-orange-500 to-rose-400",
    accentGradient: "from-orange-400/14 via-rose-300/10 to-amber-200/5",
    iconBgClass: "bg-orange-500/12 text-orange-700 border-orange-400/25",
  },
  religious: {
    value: "religious",
    label: "Religious",
    fullLabel: "Religious Holiday",
    badgeClass:
      "border border-violet-400/30 bg-gradient-to-r from-violet-500/12 to-pink-500/10 text-violet-900",
    pillClass:
      "border border-violet-400/25 bg-gradient-to-r from-violet-500/12 to-pink-400/10 text-violet-950 hover:from-violet-500/20 hover:to-pink-400/18",
    dotClass: "bg-violet-500",
    barClass: "bg-gradient-to-r from-violet-500 to-pink-500",
    accentGradient: "from-violet-400/14 via-pink-300/10 to-fuchsia-200/5",
    iconBgClass: "bg-violet-500/12 text-violet-700 border-violet-400/25",
  },
  company: {
    value: "company",
    label: "Company",
    fullLabel: "Company Holiday",
    badgeClass:
      "border border-emerald-400/30 bg-gradient-to-r from-emerald-500/12 to-teal-400/12 text-emerald-900",
    pillClass:
      "border border-emerald-400/25 bg-gradient-to-r from-emerald-500/12 to-teal-400/10 text-emerald-950 hover:from-emerald-500/20 hover:to-teal-400/18",
    dotClass: "bg-emerald-500",
    barClass: "bg-gradient-to-r from-emerald-500 to-teal-400",
    accentGradient: "from-emerald-400/14 via-teal-300/10 to-emerald-200/5",
    iconBgClass: "bg-emerald-500/12 text-emerald-700 border-emerald-400/25",
  },
  optional: {
    value: "optional",
    label: "Optional",
    fullLabel: "Optional Holiday",
    badgeClass:
      "border border-sky-400/30 bg-gradient-to-r from-sky-500/12 to-cyan-400/12 text-sky-900",
    pillClass:
      "border border-sky-400/25 bg-gradient-to-r from-sky-500/12 to-cyan-400/10 text-sky-950 hover:from-sky-500/20 hover:to-cyan-400/18",
    dotClass: "bg-sky-500",
    barClass: "bg-gradient-to-r from-sky-500 to-cyan-400",
    accentGradient: "from-sky-400/14 via-cyan-300/10 to-blue-200/5",
    iconBgClass: "bg-sky-500/12 text-sky-700 border-sky-400/25",
  },
};

export interface PolicyTypeMeta {
  value: HolidayPolicyType;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const HOLIDAY_POLICY_META: Record<HolidayPolicyType, PolicyTypeMeta> = {
  national_gazetted: {
    value: "national_gazetted",
    label: "National / Gazetted",
    shortLabel: "Gazetted",
    description: "Applies organization-wide as a public holiday.",
    badgeClass:
      "border border-indigo-400/30 bg-indigo-500/10 text-indigo-800",
  },
  restricted_optional: {
    value: "restricted_optional",
    label: "Restricted / Optional",
    shortLabel: "Optional",
    description: "Employees may opt in per company optional-leave policy.",
    badgeClass:
      "border border-sky-400/30 bg-sky-500/10 text-sky-900",
  },
  company_declared: {
    value: "company_declared",
    label: "Company-Declared",
    shortLabel: "Company",
    description: "Declared by HR as an official company holiday.",
    badgeClass:
      "border border-emerald-400/30 bg-emerald-500/10 text-emerald-800",
  },
  regional: {
    value: "regional",
    label: "Regional / State",
    shortLabel: "Regional",
    description: "Location-specific state or union territory observance.",
    badgeClass:
      "border border-amber-400/35 bg-amber-500/10 text-amber-900",
  },
};

/**
 * Extensible applicability groups supporting Pan-India, Company-specific,
 * all 28 Indian States, and all 8 Union Territories.
 */
export const INDIA_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const INDIA_UNION_TERRITORIES = [
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const APPLICABILITY_SCOPES = [
  "All India",
  "Company-specific",
] as const;

export const INDIAN_STATES_AND_UTS = [
  ...APPLICABILITY_SCOPES,
  ...INDIA_STATES,
  ...INDIA_UNION_TERRITORIES,
] as const;

export function isHolidayCategory(value: unknown): value is HolidayCategory {
  return (
    typeof value === "string" &&
    (HOLIDAY_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isHolidayPolicyType(value: unknown): value is HolidayPolicyType {
  return (
    typeof value === "string" &&
    (HOLIDAY_POLICY_TYPES as readonly string[]).includes(value)
  );
}
