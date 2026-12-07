import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSupabase, type SupabaseClient } from '@savran/supabase-client';

/**
 * Yalnız publishable anahtar (EXPO_PUBLIC_*). service_role burada ASLA olmaz.
 * Değerler .env dosyasından gelir (repo'ya girmez); örnek: .env.example
 */
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createSupabase(
      {
        url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
        publishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
      },
      {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          // Google girişi geri dönüşünde kod → oturum (PKCE); token adres çubuğunda taşınmaz.
          flowType: 'pkce',
        },
      },
    );
  }
  return client;
}
