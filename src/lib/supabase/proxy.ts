import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";
import { getAppRedirectUrl } from "./redirect-url";

export async function updateSession(request: NextRequest) {
  const config = getSupabaseConfig();
  if (!config) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const pathname = request.nextUrl.pathname;
  const appPath =
    basePath && pathname.startsWith(basePath)
      ? pathname.slice(basePath.length) || "/"
      : pathname;
  const publicRoute =
    appPath === "/" || appPath === "/login" || appPath === "/auth/callback";

  if (appPath === "/login" && user) {
    return NextResponse.redirect(getAppRedirectUrl(request, "/dashboard"));
  }
  if (publicRoute) return response;
  if (!user) {
    return NextResponse.redirect(getAppRedirectUrl(request, "/login"));
  }
  return response;
}
