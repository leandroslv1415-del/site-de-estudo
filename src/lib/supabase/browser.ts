import { createBrowserClient } from "@supabase/ssr";
import { AUTH_COOKIE_OPTIONS } from "@/lib/supabase/auth-config";

export function createBrowserSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !key) {
    throw new Error(
      "Configuração pública do Supabase ausente no navegador.",
    );
  }

  return createBrowserClient(url, key, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
  });
}
