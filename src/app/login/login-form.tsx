"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function LoginForm({ configured }: { configured: boolean }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase is not configured. Ask your administrator to set the environment variables.");
      return;
    }

    setLoading(true);
    const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
    const redirectOrigin =
      process.env.NEXT_PUBLIC_APP_ORIGIN ?? window.location.origin;
    const redirectTo = new URL(`${basePath}/auth/callback`, redirectOrigin).toString();
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (authError) {
      setError("Google sign-in could not be started. Check the Supabase OAuth configuration.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {!configured && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to connect this app.
        </p>
      )}
      {error && (
        <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <button
        className="flex h-11 w-full items-center justify-center rounded-lg bg-[#4b45c6] px-4 text-sm font-semibold text-white transition hover:bg-[#3c37a8] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={!configured || loading}
        onClick={signIn}
        type="button"
      >
        {loading ? "Connecting to Google…" : "Continue with Google"}
      </button>
    </div>
  );
}
