import fs from "fs/promises";
import path from "path";

export interface EmployeeRecord {
  id: string;
  name: string;
  password: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH = path.join(DATA_DIR, "employees.json");

async function ensureFile(): Promise<void> {
  try {
    await fs.access(FILE_PATH);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    // Seed from .env EMPLOYEE_CREDENTIALS if present, otherwise empty array
    const seed = process.env.EMPLOYEE_CREDENTIALS || "[]";
    await fs.writeFile(FILE_PATH, seed, "utf-8");
  }
}

export async function readEmployees(): Promise<EmployeeRecord[]> {
  await ensureFile();
  try {
    const raw = await fs.readFile(FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is EmployeeRecord =>
        typeof item?.id === "string" &&
        typeof item?.name === "string" &&
        typeof item?.password === "string"
    );
  } catch (error) {
    console.error("Failed to read data/employees.json:", error);
    return [];
  }
}

export async function writeEmployees(employees: EmployeeRecord[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(employees, null, 2), "utf-8");
}