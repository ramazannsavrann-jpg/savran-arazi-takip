import { dayZone } from '@savran/shared';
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
  const client = createClient<Database>(config.url, config.publishableKey, {
    ...options,
    global: { fetch: withTimeZone, ...options?.global },
  });
  configs.set(client, config);
  return client;
}

/** Yurt dışında veritabanı isteklerine cihazın saat dilimini ekler (KARARLAR 106); Türkiye'de başlık gitmez. */
export const withTimeZone: typeof fetch = (input, init) => {
  const zone = dayZone();
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!zone || !url.includes('/rest/v1/')) return fetch(input, init);
  const headers = new Headers(init?.headers);
  headers.set('x-time-zone', zone);
  return fetch(input, { ...init, headers });
};

const configs = new WeakMap<object, SupabaseConfig>();

/**
 * Aynı projeye bağlı, oturumu yalnız bellekte tutan geçici istemci. Asıl istemcinin oturumunu
 * etkilemeden ara adımlar (ör. şifre yenileme kodu) yapmak için. createSupabase ile oluşturulmamış
 * istemcide null döner.
 */
export function isolatedClientFor(client: SupabaseClient<Database>): SupabaseClient<Database> | null {
  const config = configs.get(client);
  if (!config) return null;
  return createClient<Database>(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
