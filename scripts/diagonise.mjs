import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const line of readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m && process.env[m[1]] === undefined) {
    const v = m[2];
    process.env[m[1]] = (v[0] === '"' || v[0] === "'") && v.endsWith(v[0]) ? v.slice(1, -1) : v;
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

for (const [label, email, password] of [
  ["Admin", process.env.ADMIN_ID, process.env.ADMIN_PASSWORD],
  ["HR", process.env.HR_ID, process.env.HR_PASSWORD],
]) {
  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authErr } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (authErr || !authData.user) {
    console.log(label, "-> AUTH FAILED:", authErr?.message);
    continue;
  }

  const { data: rpcData, error: rpcErr } = await client.rpc("get_my_hrm_profile");
  console.log(label, "-> AUTH OK:", authData.user.id);
  console.log(label, "-> RPC get_my_hrm_profile:", rpcData, "err:", rpcErr?.message ?? null);
}