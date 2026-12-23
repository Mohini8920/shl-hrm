export const moduleKeys = [
  "employees",
  "departments",
  "designations",
  "attendance",
  "leaves",
  "holidays",
] as const;

export type ModuleKey = (typeof moduleKeys)[number];
export type FieldKind = "text" | "email" | "date" | "time" | "select" | "textarea";
export type SelectOption = { value: string; label: string };
export type ModuleField = {
  name: string;
  label: string;
  kind?: FieldKind;
  required?: boolean;
  placeholder?: string;
  optionsKey?: string;
  choices?: SelectOption[];
};
export type ModuleDefinition = {
  title: string;
  description: string;
  table: string;
  fields: ModuleField[];
  columns: { key: string; label: string }[];
  editable: boolean;
};

export const moduleDefinitions: Record<ModuleKey, ModuleDefinition> = {
  employees: {
    title: "Employees",
    description: "Maintain employee records for your organization.",
    table: "employees",
    fields: [
      { name: "employee_code", label: "Employee ID", required: true, placeholder: "e.g. EMP-001" },
      { name: "first_name", label: "First name", required: true, placeholder: "First name" },
      { name: "last_name", label: "Last name", required: true, placeholder: "Last name" },
      { name: "email", label: "Email", kind: "email", placeholder: "name@company.com" },
      { name: "phone", label: "Phone", placeholder: "+91 98765 43210" },
      { name: "department_id", label: "Department", kind: "select", optionsKey: "departments" },
      { name: "designation_id", label: "Designation", kind: "select", optionsKey: "designations" },
      { name: "hire_date", label: "Hire date", kind: "date" },
      {
        name: "employment_type",
        label: "Employment type",
        kind: "select",
        required: true,
        choices: [
          { value: "full_time", label: "Full time" },
          { value: "part_time", label: "Part time" },
          { value: "contract", label: "Contract" },
          { value: "intern", label: "Intern" },
        ],
      },
      {
        name: "status",
        label: "Status",
        kind: "select",
        required: true,
        choices: [
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" },
          { value: "on_leave", label: "On leave" },
          { value: "terminated", label: "Terminated" },
        ],
      },
    ],
    columns: [
      { key: "employee_code", label: "Employee ID" },
      { key: "full_name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "department_name", label: "Department" },
      { key: "designation_title", label: "Designation" },
      { key: "employment_type", label: "Type" },
      { key: "hire_date", label: "Hire date" },
      { key: "status", label: "Status" },
    ],
    editable: true,
  },
  departments: {
    title: "Departments",
    description: "Organize employees into business departments.",
    table: "departments",
    fields: [
      { name: "name", label: "Department name", required: true },
      { name: "description", label: "Description", kind: "textarea" },
    ],
    columns: [
      { key: "name", label: "Department" },
      { key: "description", label: "Description" },
      { key: "created_at", label: "Created" },
    ],
    editable: true,
  },
  designations: {
    title: "Designations",
    description: "Maintain job titles and their department associations.",
    table: "designations",
    fields: [
      { name: "title", label: "Designation", required: true },
      { name: "department_id", label: "Department", kind: "select", optionsKey: "departments" },
      { name: "description", label: "Description", kind: "textarea" },
    ],
    columns: [
      { key: "title", label: "Designation" },
      { key: "department_name", label: "Department" },
      { key: "description", label: "Description" },
    ],
    editable: true,
  },
  attendance: {
    title: "Attendance",
    description: "Record and review daily employee attendance.",
    table: "attendance",
    fields: [
      { name: "employee_id", label: "Employee", kind: "select", optionsKey: "employees", required: true },
      { name: "work_date", label: "Date", kind: "date", required: true },
      { name: "check_in", label: "Check in", kind: "time" },
      { name: "check_out", label: "Check out", kind: "time" },
      {
        name: "status",
        label: "Status",
        kind: "select",
        required: true,
        choices: [
          { value: "present", label: "Present" },
          { value: "absent", label: "Absent" },
          { value: "late", label: "Late" },
          { value: "half_day", label: "Half day" },
          { value: "leave", label: "Leave" },
        ],
      },
      { name: "notes", label: "Notes", kind: "textarea" },
    ],
    columns: [
      { key: "employee_name", label: "Employee" },
      { key: "work_date", label: "Date" },
      { key: "check_in", label: "Check in" },
      { key: "check_out", label: "Check out" },
      { key: "status", label: "Status" },
    ],
    editable: true,
  },
  leaves: {
    title: "Leave management",
    description: "Create leave requests for employees and review their status.",
    table: "leave_requests",
    fields: [
      { name: "employee_id", label: "Employee", kind: "select", optionsKey: "employees", required: true },
      {
        name: "leave_type",
        label: "Leave type",
        kind: "select",
        required: true,
        choices: [
          { value: "annual", label: "Annual" },
          { value: "sick", label: "Sick" },
          { value: "personal", label: "Personal" },
          { value: "unpaid", label: "Unpaid" },
          { value: "other", label: "Other" },
        ],
      },
      { name: "start_date", label: "Start date", kind: "date", required: true },
      { name: "end_date", label: "End date", kind: "date", required: true },
      { name: "reason", label: "Reason", kind: "textarea", required: true },
    ],
    columns: [
      { key: "employee_name", label: "Employee" },
      { key: "leave_type", label: "Type" },
      { key: "start_date", label: "From" },
      { key: "end_date", label: "To" },
      { key: "status", label: "Status" },
      { key: "reason", label: "Reason" },
    ],
    editable: false,
  },
  holidays: {
    title: "Holiday calendar",
    description: "Manage organization holidays and dates.",
    table: "holidays",
    fields: [
      { name: "name", label: "Holiday name", required: true },
      { name: "holiday_date", label: "Date", kind: "date", required: true },
      { name: "description", label: "Description", kind: "textarea" },
    ],
    columns: [
      { key: "name", label: "Holiday" },
      { key: "holiday_date", label: "Date" },
      { key: "description", label: "Description" },
    ],
    editable: true,
  },
};

export function isModuleKey(value: string): value is ModuleKey {
  return moduleKeys.includes(value as ModuleKey);
}
