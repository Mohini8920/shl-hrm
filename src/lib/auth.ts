import { cookies } from "next/headers";
import crypto from "crypto";
import { readEmployees } from "@/lib/employee-store";

export type UserRole = "admin" | "hr" | "employee";

export interface SessionUser {
  id: string;
  role: UserRole;
  name?: string;
  expiresAt?: number;
}

const COOKIE_NAME = "shl_hrm_session";

function cleanEnvValue(value: string | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getAuthSecret(): string {
  const configured = cleanEnvValue(process.env.AUTH_SECRET);
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? "" : "local-development-only";
}

function sign(payload: string): string | null {
  const secret = getAuthSecret();
  if (!secret) return null;
  const hmac = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${Buffer.from(payload).toString("base64url")}.${hmac}`;
}

function verify(token: string): SessionUser | null {
  const secret = getAuthSecret();
  if (!secret) return null;
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) return null;

  const encoded = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);

  try {
    const payload = Buffer.from(encoded, "base64url").toString("utf-8");
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(payload)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf-8");
    const expBuf = Buffer.from(expectedSig, "utf-8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const session = JSON.parse(payload) as Partial<SessionUser>;
    if (
      !session ||
      typeof session.id !== "string" ||
      !["admin", "hr", "employee"].includes(String(session.role)) ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Date.now() ||
      (session.name !== undefined && typeof session.name !== "string")
    ) {
      return null;
    }
    return session as SessionUser;
  } catch {
    return null;
  }
}

export async function authenticateUser(
  role: UserRole,
  id: string,
  password: string,
): Promise<SessionUser | null> {
  const trimmedId = id.trim();
  const normalizedId = trimmedId.toLowerCase();

  if (role === "admin") {
    const adminId = cleanEnvValue(process.env.ADMIN_ID);
    const adminPassword = cleanEnvValue(process.env.ADMIN_PASSWORD);
    if (
      adminId &&
      adminPassword &&
      normalizedId === adminId.toLowerCase() &&
      password === adminPassword
    ) {
      return { id: adminId, name: "Administrator", role: "admin" };
    }
    return null;
  }

  if (role === "hr") {
    const hrId = cleanEnvValue(process.env.HR_ID);
    const hrPassword = cleanEnvValue(process.env.HR_PASSWORD);
    if (
      hrId &&
      hrPassword &&
      normalizedId === hrId.toLowerCase() &&
      password === hrPassword
    ) {
      return { id: hrId, name: "HR Manager", role: "hr" };
    }
    return null;
  }

  if (role === "employee") {
    try {
      const employees = await readEmployees();
      const matched = employees.find(
        (emp) =>
          emp.id.trim().toLowerCase() === normalizedId &&
          emp.password === password,
      );
      if (matched) {
        return {
          id: matched.id.trim(),
          name: matched.name.trim(),
          role: "employee",
        };
      }
    } catch (error) {
      console.error("Failed to read employee store during login:", error);
    }

    // Fallback to single .env EMPLOYEE_ID / EMPLOYEE_PASSWORD if configured
    const employeeId = cleanEnvValue(process.env.EMPLOYEE_ID);
    const employeePassword = cleanEnvValue(process.env.EMPLOYEE_PASSWORD);
    if (
      employeeId &&
      employeePassword &&
      normalizedId === employeeId.toLowerCase() &&
      password === employeePassword
    ) {
      return { id: employeeId, name: "Employee", role: "employee" };
    }
  }

  return null;
}

export async function validateCredentials(
  role: UserRole,
  id: string,
  password: string,
): Promise<boolean> {
  const user = await authenticateUser(role, id, password);
  return user !== null;
}

export async function createSession(user: SessionUser) {
  const expiresAt = Date.now() + 60 * 60 * 8 * 1000;
  const token = sign(JSON.stringify({ ...user, expiresAt }));
  if (!token) return false;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
  return true;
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
      return "/dashboard";
    case "admin":
      return "/dashboard";
    case "employee":
    default:
      return "/dashboard";
  }
}
