import "server-only";

import { createClient } from "@supabase/supabase-js";
import { publicConfiguration } from "@/lib/supabase/env.mts";

/** Cliente para consultas com as permissões do Data API. */
export function createPublicSupabaseClient() {
  const { url, key } = publicConfiguration(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
