import fs from "fs/promises";
import path from "path";
import bundledEmployees from "../../data/employees.json";

export interface EmployeeRecord {
  id: string;
  name: string;
  password: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH = path.join(DATA_DIR, "employees.json");

function normalizeEmployeeList(raw: unknown): EmployeeRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is EmployeeRecord =>
        typeof item?.id === "string" &&
        typeof item?.name === "string" &&
        typeof item?.password === "string" &&
        item.id.trim().length > 0 &&
        item.password.length > 0,
    )
    .map((item) => ({
      id: item.id.trim(),
      name: item.name.trim(),
      password: item.password,
    }));
}

function parseEnvEmployees(): EmployeeRecord[] {
  const raw = process.env.EMPLOYEE_CREDENTIALS?.trim();
  if (!raw) return [];
  const unwrapped =
    (raw.startsWith("'") && raw.endsWith("'")) ||
    (raw.startsWith('"') && raw.endsWith('"'))
      ? raw.slice(1, -1)
      : raw;
  try {
    return normalizeEmployeeList(JSON.parse(unwrapped));
  } catch {
    return [];
  }
}

function mergeEmployees(
  primary: EmployeeRecord[],
  secondary: EmployeeRecord[],
): EmployeeRecord[] {
  const byId = new Map<string, EmployeeRecord>();
  for (const emp of secondary) {
    byId.set(emp.id.toLowerCase(), emp);
  }
  for (const emp of primary) {
    byId.set(emp.id.toLowerCase(), emp);
  }
  return Array.from(byId.values());
}

/**
 * Safely reads employee login credentials across both local Node and read-only
 * Vercel Serverless runtimes (never attempts fs.mkdir/fs.writeFile during reads).
 * Priority: EMPLOYEE_CREDENTIALS env > disk data/employees.json > statically bundled data/employees.json.
 */
export async function readEmployees(): Promise<EmployeeRecord[]> {
  const envEmployees = parseEnvEmployees();
  const staticFallback = normalizeEmployeeList(bundledEmployees);

  let diskEmployees: EmployeeRecord[] = [];
  try {
    const raw = await fs.readFile(FILE_PATH, "utf-8");
    diskEmployees = normalizeEmployeeList(JSON.parse(raw));
  } catch {
    // On Vercel serverless functions, runtime filesystem access to data/employees.json
    // may not be available; fall back cleanly to the statically bundled JSON.
    diskEmployees = staticFallback;
  }

  return mergeEmployees(
    envEmployees,
    diskEmployees.length > 0 ? diskEmployees : staticFallback,
  );
}

export async function writeEmployees(employees: EmployeeRecord[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(employees, null, 2), "utf-8");
}
