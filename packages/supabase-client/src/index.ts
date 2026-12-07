import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Database } from './database.types';

/**
 * Supabase istemcisi. Yalnız URL + publishable (anon) anahtar kabul eder.
 * service_role anahtarı mobil uygulamaya ve web istemcisine ASLA konmaz.
 */
export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

export function assertPublishableKey(key: string): void {
  if (!key) {
    throw new Error('Supabase publishable anahtarı eksik');
  }
  if (key.startsWith('sb_secret_')) {
    throw new Error('Gizli (secret) anahtar istemcide kullanılamaz');
  }
  // Eski JWT anahtarlarında rol, payload içindedir.
  const parts = key.split('.');
  if (parts.length === 3 && parts[1]) {
    try {
      const payload = JSON.parse(decodeBase64Url(parts[1])) as { role?: string };
      if (payload.role === 'service_role') {
        throw new Error('service_role anahtarı istemcide kullanılamaz');
      }
    } catch (e) {
      if (e instanceof Error && e.message.includes('service_role')) throw e;
    }
  }
}

function decodeBase64Url(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  return atob(padded);
}

export function createSupabase(
  config: SupabaseConfig,
  options?: SupabaseClientOptions<'public'>,
): SupabaseClient<Database> {
  if (!config.url) {
    throw new Error('Supabase URL eksik');
  }
  assertPublishableKey(config.publishableKey);
  return createClient<Database>(config.url, config.publishableKey, options);
}

export type { SupabaseClient };
/** Veritabanı tipleri: `npx supabase gen types typescript --local` ile üretilir (CI farkı denetler). */
export type { Database, Json, Tables, TablesInsert, TablesUpdate } from './database.types';
