import "server-only";

import { createClient } from "@supabase/supabase-js";
import { adminConfiguration } from "@/lib/supabase/env.mts";

/** A chave administrativa ignora RLS. Use apenas em operações autorizadas no servidor. */
export function createAdminSupabaseClient() {
  const { url, key } = adminConfiguration(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
  );

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
