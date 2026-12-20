import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_COOKIE_OPTIONS,
  hasSessionCookie,
  publicAuthConfig,
} from "@/lib/supabase/auth-config";

export async function proxy(request: NextRequest) {
  if (!hasSessionCookie(request.cookies.getAll())) {
    return NextResponse.next();
  }

  const { url, key } = publicAuthConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        const previous = response;
        response = NextResponse.next({ request });
        for (const cookie of previous.cookies.getAll()) {
          response.cookies.set(cookie);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  await supabase.auth.getClaims();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/callback).*)"],
};
