import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const instant = false;

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  if (!getSupabaseConfig()) {
    return <AccessMessage title="Supabase configuration required" message="Set the HRM Supabase URL and publishable/anon key in the deployment environment." />;
  }

  const supabase = await createClient();
  if (!supabase) {
    return <AccessMessage title="Supabase unavailable" message="Check the HRM Supabase environment variables." />;
  }
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("organization_id,role,full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Could not load HRM workspace profile:", profileError.message);
    return <AccessMessage title="Profile unavailable" message="Your shared SHL profile could not be loaded. Ask an administrator to check Supabase access." />;
  }
  if (!profile?.organization_id) {
    return <AccessMessage title="Organization access required" message="Your Google account is authenticated but is not assigned to an SHL organization. Ask an organization admin to add you before using HRM." />;
  }

  const { data: organization, error: organizationError } = await supabase
    .from("organizations")
    .select("name")
    .eq("id", profile.organization_id)
    .maybeSingle();
  if (organizationError || !organization) {
    console.error("Could not load HRM organization:", organizationError?.message);
    return <AccessMessage title="Organization unavailable" message="The organization linked to your SHL profile could not be loaded." />;
  }

  return (
    <AppShell
      email={user.email ?? ""}
      fullName={profile.full_name}
      organization={organization.name}
      role={profile.role}
    >
      {children}
    </AppShell>
  );
}

function AccessMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="max-w-xl rounded-2xl border border-[#e7e8ee] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-widest text-[#514ed5]">SOCIAL HOUSE LEARNING · HRM</p>
        <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-[#747a87]">{message}</p>
      </section>
    </main>
  );
}
