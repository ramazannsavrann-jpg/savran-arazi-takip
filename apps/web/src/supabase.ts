import { createSupabase, type SupabaseClient } from '@savran/supabase-client';

/**
 * Web istemcisi. Yalnız publishable anahtar (VITE_PUBLIC_*). service_role burada ASLA olmaz.
 * Google'dan dönüşte adresteki ?code= otomatik oturuma çevrilir (PKCE, detectSessionInUrl).
 */
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createSupabase(
      {
        url: import.meta.env.VITE_PUBLIC_SUPABASE_URL ?? '',
        publishableKey: import.meta.env.VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
      },
      { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } },
    );
  }
  return client;
}
