import { cookies } from "next/headers";
import crypto from "crypto";
import { readEmployees } from "@/lib/employee-store";

export type UserRole = "admin" | "hr" | "employee";

export interface SessionUser {
  id: string;
  role: UserRole;
  name?: string;
}

const COOKIE_NAME = "shl_hrm_session";

function sign(payload: string): string {
  const secret = process.env.AUTH_SECRET || "fallback-dev-secret";
  const hmac = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${Buffer.from(payload).toString("base64url")}.${hmac}`;
}

function verify(token: string): SessionUser | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const payload = Buffer.from(encoded, "base64url").toString("utf-8");
  const expectedToken = sign(payload);
  if (token !== expectedToken) return null;

  try {
    return JSON.parse(payload) as SessionUser;
  } catch {
    return null;
  }
}

export async function authenticateUser(
  role: UserRole,
  id: string,
  password: string
): Promise<SessionUser | null> {
  const trimmedId = id.trim();
  const normalizedId = trimmedId.toLowerCase();

  if (role === "admin") {
    if (
      process.env.ADMIN_ID &&
      process.env.ADMIN_PASSWORD &&
      normalizedId === process.env.ADMIN_ID.trim().toLowerCase() &&
      password === process.env.ADMIN_PASSWORD
    ) {
      return { id: process.env.ADMIN_ID.trim(), name: "Administrator", role: "admin" };
    }
    return null;
  }

  if (role === "hr") {
    if (
      process.env.HR_ID &&
      process.env.HR_PASSWORD &&
      normalizedId === process.env.HR_ID.trim().toLowerCase() &&
      password === process.env.HR_PASSWORD
    ) {
      return { id: process.env.HR_ID.trim(), name: "HR Manager", role: "hr" };
    }
    return null;
  }

  if (role === "employee") {
    const employees = await readEmployees();
    const matched = employees.find(
      (emp) =>
        emp.id.trim().toLowerCase() === normalizedId &&
        emp.password === password
    );
    if (matched) {
      return {
        id: matched.id.trim(),
        name: matched.name.trim(),
        role: "employee",
      };
    }

    // Fallback to single .env EMPLOYEE_ID / EMPLOYEE_PASSWORD if configured
    if (
      process.env.EMPLOYEE_ID &&
      process.env.EMPLOYEE_PASSWORD &&
      normalizedId === process.env.EMPLOYEE_ID.trim().toLowerCase() &&
      password === process.env.EMPLOYEE_PASSWORD
    ) {
      return { id: process.env.EMPLOYEE_ID.trim(), name: "Employee", role: "employee" };
    }
  }

  return null;
}

export async function validateCredentials(
  role: UserRole,
  id: string,
  password: string
): Promise<boolean> {
  const user = await authenticateUser(role, id, password);
  return user !== null;
}

export async function createSession(user: SessionUser) {
  const token = sign(JSON.stringify(user));
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verify(token);
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case "hr":
      // return "/hr";
    case "admin":
    case "employee":
    default:
      return "/dashboard";
  }
}