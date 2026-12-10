import { createClient } from "@/lib/supabase/server";

/** Return only a user verified by Supabase Auth on the server. */
export async function getSession() {
  const supabase = await createClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser();
    return error ? null : data.user;
  } catch {
    return null;
  }
}
