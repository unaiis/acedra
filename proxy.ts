import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/supabase/config";

/** Keeps the sign-in session fresh. Each page still checks for itself who is signed in. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseConfig();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/students/:path*",
    "/parent-communication/:path*",
    "/follow-ups/:path*",
    "/assessments/:path*",
    "/settings",
    "/search",
    "/help",
    "/welcome/:path*",
    "/sign-in",
    "/set-up-account",
    "/new-password",
    "/no-access",
  ],
};
