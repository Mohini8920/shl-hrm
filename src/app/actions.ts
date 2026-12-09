"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Could not sign out from HRM:", error.message);
      throw new Error("Could not sign out. Please try again.");
    }
  }
  redirect("/login");
}
