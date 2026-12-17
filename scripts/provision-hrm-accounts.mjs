import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const envFile = resolve(process.cwd(), ".env.local");
try {
  const contents = readFileSync(envFile, "utf8").replace(/^\uFEFF/, "");
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    const rawValue = match[2];
    const quote = rawValue[0];
    const value =
      (quote === '"' || quote === "'") && rawValue.endsWith(quote)
        ? rawValue.slice(1, -1)
        : rawValue;
    process.env[match[1]] = value;
  }
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name} in the local environment.`);
  return value;
}

const url = required("NEXT_PUBLIC_SUPABASE_URL");
const supabaseUrl = new URL(url);
const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
if (
  !localHosts.has(supabaseUrl.hostname) &&
  process.env.ALLOW_REMOTE_HRM_PROVISIONING?.trim() !== "1"
) {
  throw new Error(
    "Refusing to provision a non-local Supabase project. After explicit approval, set ALLOW_REMOTE_HRM_PROVISIONING=1 to continue.",
  );
}

const serviceKey =
  process.env.SUPABASE_SECRET_KEY?.trim() ||
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (!serviceKey) {
  throw new Error(
    "Missing SUPABASE_SECRET_KEY (preferred) or SUPABASE_SERVICE_ROLE_KEY in the local environment.",
  );
}
const accounts = [
  {
    portal: "Admin",
    email: required("ADMIN_ID").toLowerCase(),
    password: required("ADMIN_PASSWORD"),
    fullName: "SHL Administrator",
    role: "admin",
  },
  {
    portal: "HR",
    email: required("HR_ID").toLowerCase(),
    password: required("HR_PASSWORD"),
    fullName: "HR Manager",
    role: "manager",
  },
];

if (accounts[0].email === accounts[1].email) {
  throw new Error("Admin and HR must use separate email addresses.");
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: organization, error: organizationError } = await supabase
  .from("organizations")
  .select("id")
  .eq("name", "Social House Learning")
  .maybeSingle();

if (organizationError || !organization) {
  throw new Error(
    organizationError?.message ??
      "Could not find the Social House Learning organization.",
  );
}

async function listUsers() {
  const users = [];
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw new Error(`Could not list Auth users: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
  throw new Error("Stopped after 100 pages while listing Auth users.");
}

const users = await listUsers();

for (const account of accounts) {
  const existing = users.find(
    (user) => user.email?.toLowerCase() === account.email,
  );

  const authResult = existing
    ? await supabase.auth.admin.updateUserById(existing.id, {
        email: account.email,
        password: account.password,
        email_confirm: true,
        user_metadata: { full_name: account.fullName },
      })
    : await supabase.auth.admin.createUser({
        email: account.email,
        password: account.password,
        email_confirm: true,
        user_metadata: { full_name: account.fullName },
      });

  if (authResult.error || !authResult.data.user) {
    throw new Error(
      `Could not provision the ${account.portal} account: ${authResult.error?.message ?? "No user returned."}`,
    );
  }

  const { data: currentProfile, error: currentProfileError } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", authResult.data.user.id)
    .maybeSingle();
  if (currentProfileError) {
    throw new Error(
      `Could not check the ${account.portal} profile: ${currentProfileError.message}`,
    );
  }
  const fullName = currentProfile?.full_name || account.fullName;

  const profileFields = {
    organization_id: organization.id,
    full_name: fullName,
    role: account.role,
  };
  const profileWrite = currentProfile
    ? await supabase
        .from("profiles")
        .update(profileFields)
        .eq("id", authResult.data.user.id)
    : await supabase.from("profiles").insert({
        id: authResult.data.user.id,
        ...profileFields,
      });

  if (profileWrite.error) {
    throw new Error(
      `Auth user was created, but the ${account.portal} profile could not be saved: ${profileWrite.error.message}`,
    );
  }

  console.log(`${account.portal} account is ready in Supabase Auth.`);
}

console.log("Both HRM portal accounts are provisioned.");
