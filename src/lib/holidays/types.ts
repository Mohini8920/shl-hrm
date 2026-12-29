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
  | "authenticated-manager"
  | "authenticated-member";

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
      "border border-[#193B54]/25 bg-gradient-to-r from-[#193B54]/12 to-[#286B85]/12 text-[#111D2D]",
    pillClass:
      "border border-[#193B54]/20 bg-gradient-to-r from-[#193B54]/12 to-[#286B85]/10 text-[#111D2D] hover:from-[#193B54]/20 hover:to-[#286B85]/18",
    dotClass: "bg-[#193B54]",
    barClass: "bg-gradient-to-r from-[#111D2D] to-[#286B85]",
    accentGradient: "from-[#193B54]/14 via-[#286B85]/10 to-[#A6DDE0]/10",
    iconBgClass: "bg-[#193B54]/10 text-[#193B54] border-[#193B54]/20",
  },
  festival: {
    value: "festival",
    label: "Festival",
    fullLabel: "Festival",
    badgeClass:
      "border border-amber-500/30 bg-gradient-to-r from-amber-500/12 to-yellow-400/12 text-amber-950",
    pillClass:
      "border border-amber-500/25 bg-gradient-to-r from-amber-500/12 to-yellow-400/10 text-amber-950 hover:from-amber-500/20 hover:to-yellow-400/18",
    dotClass: "bg-amber-600",
    barClass: "bg-gradient-to-r from-amber-500 to-yellow-500",
    accentGradient: "from-amber-400/14 via-yellow-300/10 to-[#EAF9F6]/20",
    iconBgClass: "bg-amber-500/12 text-amber-800 border-amber-500/25",
  },
  religious: {
    value: "religious",
    label: "Religious",
    fullLabel: "Religious Holiday",
    badgeClass:
      "border border-sky-500/30 bg-gradient-to-r from-sky-500/12 to-cyan-400/12 text-sky-950",
    pillClass:
      "border border-sky-500/25 bg-gradient-to-r from-sky-500/12 to-cyan-400/10 text-sky-950 hover:from-sky-500/20 hover:to-cyan-400/18",
    dotClass: "bg-sky-600",
    barClass: "bg-gradient-to-r from-sky-600 to-cyan-500",
    accentGradient: "from-sky-400/14 via-cyan-300/10 to-[#EAF9F6]/20",
    iconBgClass: "bg-sky-500/12 text-sky-800 border-sky-500/25",
  },
  company: {
    value: "company",
    label: "Company",
    fullLabel: "Company Holiday",
    badgeClass:
      "border border-teal-500/30 bg-gradient-to-r from-teal-500/12 to-emerald-400/12 text-teal-950",
    pillClass:
      "border border-teal-500/25 bg-gradient-to-r from-teal-500/12 to-emerald-400/10 text-teal-950 hover:from-teal-500/20 hover:to-emerald-400/18",
    dotClass: "bg-teal-600",
    barClass: "bg-gradient-to-r from-teal-600 to-emerald-500",
    accentGradient: "from-teal-400/14 via-emerald-300/10 to-[#EAF9F6]/20",
    iconBgClass: "bg-teal-500/12 text-teal-800 border-teal-500/25",
  },
  optional: {
    value: "optional",
    label: "Optional",
    fullLabel: "Optional Holiday",
    badgeClass:
      "border border-[#4AA7B6]/35 bg-gradient-to-r from-[#4AA7B6]/15 to-[#A6DDE0]/25 text-[#193B54]",
    pillClass:
      "border border-[#4AA7B6]/30 bg-gradient-to-r from-[#4AA7B6]/14 to-[#A6DDE0]/22 text-[#111D2D] hover:from-[#4AA7B6]/24 hover:to-[#A6DDE0]/34",
    dotClass: "bg-[#4AA7B6]",
    barClass: "bg-gradient-to-r from-[#286B85] to-[#4AA7B6]",
    accentGradient: "from-[#4AA7B6]/15 via-[#A6DDE0]/18 to-[#EAF9F6]/25",
    iconBgClass: "bg-[#4AA7B6]/14 text-[#286B85] border-[#4AA7B6]/30",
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
      "border border-[#193B54]/25 bg-[#193B54]/10 text-[#111D2D]",
  },
  restricted_optional: {
    value: "restricted_optional",
    label: "Restricted / Optional",
    shortLabel: "Optional",
    description: "Employees may opt in per company optional-leave policy.",
    badgeClass:
      "border border-[#4AA7B6]/35 bg-[#A6DDE0]/25 text-[#193B54]",
  },
  company_declared: {
    value: "company_declared",
    label: "Company-Declared",
    shortLabel: "Company",
    description: "Declared by HR as an official company holiday.",
    badgeClass:
      "border border-teal-500/30 bg-teal-500/10 text-teal-900",
  },
  regional: {
    value: "regional",
    label: "Regional / State",
    shortLabel: "Regional",
    description: "Location-specific state or union territory observance.",
    badgeClass:
      "border border-amber-500/35 bg-amber-500/10 text-amber-950",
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
