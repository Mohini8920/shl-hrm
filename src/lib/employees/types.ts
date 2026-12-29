export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "intern",
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYEE_STATUSES = [
  "active",
  "on_leave",
  "inactive",
  "terminated",
] as const;

export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export interface EmployeeDepartmentOption {
  id: string;
  name: string;
}

export interface EmployeeDesignationOption {
  id: string;
  title: string;
  department_id: string | null;
}

export interface EmployeeRecord {
  id: string;
  organization_id: string;
  profile_id: string | null;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  department_id: string | null;
  department_name: string | null;
  designation_id: string | null;
  designation_title: string | null;
  manager_id: string | null;
  manager_name: string | null;
  manager_code: string | null;
  hire_date: string | null;
  employment_type: EmploymentType;
  status: EmployeeStatus;
  avatar_url: string | null;
  address: string | null;
  work_location: string | null;
  notes: string | null;
  direct_reports_count: number;
  created_at: string;
  updated_at: string;
}

export interface EmployeePermissions {
  canManage: boolean;
  mode: "authenticated-manager" | "authenticated-member";
}

export type EmployeeFormFieldName =
  | "employee_code"
  | "first_name"
  | "last_name"
  | "email"
  | "phone"
  | "department_id"
  | "designation_id"
  | "manager_id"
  | "hire_date"
  | "employment_type"
  | "status"
  | "avatar_url"
  | "address"
  | "work_location"
  | "notes";

export type EmployeeActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Partial<Record<EmployeeFormFieldName, string>>;
  savedEmployee?: EmployeeRecord;
  deletedId?: string;
  credentials?: {
    email: string;
    password: string;
  };
  timestamp?: number;
} | null;

export interface EmploymentTypeMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  barColor: string;
}

export const EMPLOYMENT_TYPE_META: Record<EmploymentType, EmploymentTypeMeta> = {
  full_time: {
    label: "Full-Time",
    shortLabel: "Full-Time",
    badgeClass:
      "border-[#193B54]/25 bg-[#193B54]/10 text-[#111D2D]",
    barColor: "#193B54",
  },
  part_time: {
    label: "Part-Time",
    shortLabel: "Part-Time",
    badgeClass:
      "border-[#286B85]/30 bg-[#286B85]/12 text-[#193B54]",
    barColor: "#286B85",
  },
  contract: {
    label: "Contract",
    shortLabel: "Contract",
    badgeClass:
      "border-amber-400/50 bg-amber-50/90 text-amber-800",
    barColor: "#D97706",
  },
  intern: {
    label: "Intern",
    shortLabel: "Intern",
    badgeClass:
      "border-[#4AA7B6]/40 bg-[#A6DDE0]/30 text-[#193B54]",
    barColor: "#4AA7B6",
  },
};

export interface EmployeeStatusMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
}

export const EMPLOYEE_STATUS_META: Record<EmployeeStatus, EmployeeStatusMeta> = {
  active: {
    label: "Active",
    badgeClass:
      "border-teal-300/80 bg-teal-50/90 text-teal-800",
    dotClass: "bg-teal-500",
  },
  on_leave: {
    label: "On Leave",
    badgeClass:
      "border-amber-300/80 bg-amber-50/90 text-amber-800",
    dotClass: "bg-amber-500",
  },
  inactive: {
    label: "Inactive",
    badgeClass:
      "border-slate-300/80 bg-slate-100/90 text-slate-600",
    dotClass: "bg-slate-400",
  },
  terminated: {
    label: "Terminated",
    badgeClass:
      "border-red-200/90 bg-red-50/90 text-red-700",
    dotClass: "bg-red-500",
  },
};
