// check-profiles.mjs
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const line of readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m && process.env[m[1]] === undefined) {
    const v = m[2].trim();
    process.env[m[1]] = (v[0] === '"' || v[0] === "'") && v.endsWith(v[0]) ? v.slice(1, -1) : v;
  }
}

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const ids = [
  ["Admin", "bfddb896-59ad-4c52-8e78-319fff1ae9c7"],
  ["HR", "4205e282-3b73-46af-bb88-ccbc5b56f1d2"],
];

for (const [label, id] of ids) {
  const { data, error } = await admin.from("profiles").select("*").eq("id", id);
  console.log(label, { data, error: error?.message ?? null });
}