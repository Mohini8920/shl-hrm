import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const instant = false;

export default async function HomePage() {
  if (!getSupabaseConfig()) redirect("/login?setup=1");
  const supabase = await createClient();
  if (!supabase) redirect("/login?setup=1");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  redirect(user ? "/dashboard" : "/login");
}
