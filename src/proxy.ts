import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

const LEGACY_SESSION_COOKIE = "shl_hrm_session";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig) {
    response.cookies.delete(LEGACY_SESSION_COOKIE);
    return response;
  }

  let refreshedResponse = response;
  const supabase = createServerClient(
    supabaseConfig.url,
    supabaseConfig.key,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          refreshedResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            refreshedResponse.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  await supabase.auth.getUser();
  refreshedResponse.cookies.delete(LEGACY_SESSION_COOKIE);
  return refreshedResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
