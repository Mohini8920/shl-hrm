import { z } from "zod";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  type EmploymentType,
} from "./types";

const optionalEmail = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .email("Enter a valid email address (e.g., name@company.com).")
    .max(254, "Email address must be 254 characters or fewer."),
]);

const optionalPhone = z
  .string()
  .trim()
  .max(40, "Phone number must be 40 characters or fewer.")
  .refine(
    (val) => val === "" || /^[+\d\s().-]{6,40}$/.test(val),
    "Enter a valid phone number using digits, spaces, +, -, or parentheses.",
  );

const optionalUuid = z.union([
  z.literal(""),
  z.string().uuid("Select a valid option."),
]);

const optionalDate = z.union([
  z.literal(""),
  z.iso.date("Enter a valid joining date (YYYY-MM-DD)."),
]);

const optionalUrl = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .max(500, "Photo URL must be 500 characters or fewer.")
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      "Enter a valid http(s) image URL.",
    ),
]);

const sharedEmployeeFields = {
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(100, "First name must be 100 characters or fewer."),
  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(100, "Last name must be 100 characters or fewer."),
  email: optionalEmail.default(""),
  phone: optionalPhone.default(""),
  department_id: optionalUuid.default(""),
  designation_id: optionalUuid.default(""),
  manager_id: optionalUuid.default(""),
  hire_date: optionalDate.default(""),
  employment_type: z.enum(EMPLOYMENT_TYPES, {
    message: "Select a valid employment type.",
  }),
  status: z.enum(EMPLOYEE_STATUSES, {
    message: "Select a valid employment status.",
  }),
  avatar_url: optionalUrl.default(""),
  address: z
    .string()
    .trim()
    .max(400, "Address must be 400 characters or fewer.")
    .default(""),
  work_location: z
    .string()
    .trim()
    .max(120, "Work location must be 120 characters or fewer.")
    .default(""),
  notes: z
    .string()
    .trim()
    .max(1500, "Additional notes must be 1500 characters or fewer.")
    .default(""),
};

export const createEmployeeSchema = z.object({
  employee_code: z
    .string()
    .trim()
    .min(2, "Employee ID must be at least 2 characters.")
    .max(40, "Employee ID must be 40 characters or fewer.")
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
      "Employee ID may only contain letters, numbers, hyphens, and underscores.",
    ),
  ...sharedEmployeeFields,
});

/**
 * Update schema intentionally omits `employee_code` so Employee ID can NEVER
 * be altered after an employee record is created.
 */
export const updateEmployeeSchema = z.object({
  ...sharedEmployeeFields,
});

export const employeeIdSchema = z
  .string()
  .uuid("Invalid employee record identifier.");

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

/**
 * Generates the next sequential Employee ID using a single uniform format
 * across all employment types (Full-Time, Part-Time, Contract, Intern).
 *
 * - Automatically matches the organization's existing dominant prefix and
 *   zero-padding width (e.g., `EMP-001` -> `EMP-002`, `SHL-001` -> `SHL-002`).
 * - Defaults to `SHL-001`, `SHL-002`, ... when no patterned codes exist yet.
 * - Ignores extreme outlier numbers (e.g., accidental timestamps/6+ digit IDs)
 *   so sequential IDs never jump wildly between employees.
 */
export function generateNextEmployeeCode(
  existingCodes: string[],
  _employmentType: EmploymentType = "full_time",
): string {
  void _employmentType;

  const parsedEntries: Array<{
    prefix: string;
    num: number;
    padLength: number;
  }> = [];

  for (const raw of existingCodes) {
    const trimmed = raw.trim().toUpperCase();
    const match = /^([A-Z][A-Z0-9_-]*?[-_])(\d{1,6})$/.exec(trimmed) ??
      /^([A-Z]+)(\d{1,6})$/.exec(trimmed);
    if (!match) continue;
    const prefix = match[1];
    const digits = match[2];
    const num = Number.parseInt(digits, 10);
    if (!Number.isFinite(num) || num <= 0) continue;
    parsedEntries.push({
      prefix,
      num,
      padLength: Math.max(3, Math.min(digits.length, 4)),
    });
  }

  // Determine the dominant prefix in the organization (ignore one-off INT sub-prefixes
  // if a main prefix exists so all employees share one uniform ID format).
  let chosenPrefix = "SHL-";
  let chosenPad = 3;

  if (parsedEntries.length > 0) {
    const counts = new Map<
      string,
      { count: number; maxPad: number; minNum: number }
    >();
    for (const entry of parsedEntries) {
      const prev = counts.get(entry.prefix);
      if (prev) {
        prev.count += 1;
        prev.maxPad = Math.max(prev.maxPad, entry.padLength);
        prev.minNum = Math.min(prev.minNum, entry.num);
      } else {
        counts.set(entry.prefix, {
          count: 1,
          maxPad: entry.padLength,
          minNum: entry.num,
        });
      }
    }

    const sortedPrefixes = [...counts.entries()].sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      if (a[0].length !== b[0].length) return a[0].length - b[0].length;
      return a[1].minNum - b[1].minNum;
    });

    chosenPrefix = sortedPrefixes[0][0];
    const regularPads = parsedEntries
      .filter((e) => e.prefix === chosenPrefix && e.num <= 9999)
      .map((e) => e.padLength);
    chosenPad =
      regularPads.length > 0
        ? Math.max(...regularPads)
        : sortedPrefixes[0][1].maxPad;
  }

  // Collect numbers under the chosen prefix, ignoring wild outliers (e.g. > 9999
  // when normal sequential numbers exist) to keep consecutive IDs tight.
  const prefixNumbers = parsedEntries
    .filter((e) => e.prefix === chosenPrefix)
    .map((e) => e.num)
    .sort((a, b) => a - b);

  const regularNumbers = prefixNumbers.filter((n) => n <= 9999);
  const baseNumbers = regularNumbers.length > 0 ? regularNumbers : prefixNumbers;
  const maxSequential = baseNumbers.length > 0 ? baseNumbers[baseNumbers.length - 1] : 0;

  const normalizedSet = new Set(existingCodes.map((c) => c.trim().toUpperCase()));
  let candidateNum = maxSequential + 1;
  while (candidateNum < 999999) {
    const code = `${chosenPrefix}${String(candidateNum).padStart(chosenPad, "0")}`;
    if (!normalizedSet.has(code)) {
      return code;
    }
    candidateNum += 1;
  }

  return `${chosenPrefix}${String(existingCodes.length + 1).padStart(chosenPad, "0")}`;
}
