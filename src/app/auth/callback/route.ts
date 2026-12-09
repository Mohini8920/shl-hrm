import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAppRedirectUrl } from "@/lib/supabase/redirect-url";

function loginUrl(request: NextRequest) {
  const url = getAppRedirectUrl(request, "/login");
  url.searchParams.set("error", "google");
  return url;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient();
  if (!code || !supabase) {
    return NextResponse.redirect(loginUrl(request));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Could not exchange HRM OAuth code:", error.message);
    return NextResponse.redirect(loginUrl(request));
  }

  return NextResponse.redirect(getAppRedirectUrl(request, "/dashboard"));
}
