import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HolidayPermissions } from "./types";

const PORTAL_SESSION_COOKIE = "shl_hrm_session";

interface PortalSessionPayload {
  id?: string;
  role?: string;
  name?: string;
}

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

/**
 * Safely verifies the signed `shl_hrm_session` cookie created by the SHL HRM
 * portal login (if present) without importing external auth modules so this
 * module stays isolated and conflict-free across branches.
 */
async function readVerifiedPortalSession(): Promise<PortalSessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(PORTAL_SESSION_COOKIE)?.value;
    if (!token) return null;

    const dotIndex = token.indexOf(".");
    if (dotIndex <= 0 || dotIndex === token.length - 1) return null;

    const encoded = token.slice(0, dotIndex);
    const providedSig = token.slice(dotIndex + 1);
    const payload = Buffer.from(encoded, "base64url").toString("utf-8");

    const secret = cleanEnvValue(process.env.AUTH_SECRET);
    if (!secret) return null;
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    const providedBuf = Buffer.from(providedSig, "utf-8");
    const expectedBuf = Buffer.from(expectedSig, "utf-8");
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const parsed = JSON.parse(payload) as PortalSessionPayload & { expiresAt?: number };
    return typeof parsed?.role === "string" &&
      typeof parsed.expiresAt === "number" &&
      parsed.expiresAt > Date.now()
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/**
 * Resolves Holiday Calendar permissions cleanly across all active SHL HRM modes:
 * 1. Portal cookie session (`shl_hrm_session`): `admin` / `hr` can manage;
 *    `employee` is strictly read-only in both UI and Server Actions.
 * 2. Supabase Auth session: delegates to `public.can_manage_hrm(organizationId)`.
 * 3. Unauthenticated public-workspace mode (when public HRM access is active).
 */
export async function getHolidayPermissions(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<HolidayPermissions> {
  const portalSession = await readVerifiedPortalSession();
  if (portalSession?.role) {
    const role = portalSession.role.trim().toLowerCase();
    if (role === "admin" || role === "hr" || role === "manager") {
      return { canManage: true, mode: "authenticated-admin" };
    }
    return { canManage: false, mode: "authenticated-employee" };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (!userError && userData?.user) {
    const { data: canManage, error: rpcError } = await supabase.rpc(
      "can_manage_hrm",
      { target_organization_id: organizationId },
    );

    if (rpcError) {
      console.error("Could not evaluate can_manage_hrm RPC:", rpcError.message);
      return { canManage: false, mode: "authenticated-employee" };
    }

    return canManage === true
      ? { canManage: true, mode: "authenticated-admin" }
      : { canManage: false, mode: "authenticated-employee" };
  }

  return { canManage: true, mode: "public-workspace" };
}
