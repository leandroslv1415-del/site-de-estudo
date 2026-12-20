import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  AUTH_COOKIE_OPTIONS,
  hasSessionCookie,
  publicAuthConfig,
} from "@/lib/supabase/auth-config";

export async function createServerSupabaseClient(canSetCookies = false) {
  const { url, key } = publicAuthConfig();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        if (!canSetCookies) return;
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}

export interface AuthenticatedUserSummary {
  id: string;
  email: string;
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUserSummary | null> {
  const cookieStore = await cookies();
  if (!hasSessionCookie(cookieStore.getAll())) {
    return null;
  }

  const supabase = await createServerSupabaseClient(false);
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    return null;
  }

  const email =
    typeof data.claims.email === "string" ? data.claims.email : "Conta";

  return {
    id: data.claims.sub,
    email,
  };
}
