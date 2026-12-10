import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/+$/, "") ?? "";
  const nextPath = request.nextUrl.searchParams.get("next");
  const destinationPath =
    nextPath === "/reset-password"
      ? `${basePath}/reset-password`
      : `${basePath}/forgot-password?expired=1`;
  const response = NextResponse.redirect(new URL(destinationPath, request.url));
  const code = request.nextUrl.searchParams.get("code");
  const config = getSupabaseConfig();

  if (!code || !config) return response;

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      response.headers.set(
        "Location",
        new URL(`${basePath}/forgot-password?expired=1`, request.url).toString()
      );
    }
  } catch {
    response.headers.set(
      "Location",
      new URL(`${basePath}/forgot-password?expired=1`, request.url).toString()
    );
  }

  return response;
}
