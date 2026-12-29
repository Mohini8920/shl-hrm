import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const line of readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m && process.env[m[1]] === undefined) {
    const v = m[2].trim();
    process.env[m[1]] = (v[0] === '"' || v[0] === "'") && v.endsWith(v[0]) ? v.slice(1, -1) : v;
  }
}

const email = "gaurva.vishwakarma@shl.com";
const password = "69nVB!c&zYf@ty";

const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const { data: authData, error: authErr } = await client.auth.signInWithPassword({
  email,
  password,
});

if (authErr || !authData.user) {
  console.log("AUTH FAILED:", authErr?.message);
  process.exit(0);
}

console.log("AUTH OK:", authData.user.id, authData.user.email);

const { data: rpcData, error: rpcErr } = await client.rpc("get_my_hrm_profile");
console.log("RPC get_my_hrm_profile:", rpcData, "err:", rpcErr?.message ?? null);