import { createTtlCache } from '@savran/shared';
import { getFrequentSettings, listMyFrequentProducts, type Product } from '@savran/supabase-client';
import { getSupabase } from '@/lib/supabase';

/** Sık kullanılanlar 5 dakika bellekte tutulur; plan kaydı ve ayar değişikliği önbelleği boşaltır. */
export const FREQUENT_CACHE_MS = 5 * 60_000;

export type FrequentData = { list: Product[]; days: number };

const cache = createTtlCache<FrequentData>(async (key) => {
  const [dealerId, userId] = key.split(':');
  const supabase = getSupabase();
  const [list, settings] = await Promise.all([
    listMyFrequentProducts(supabase, dealerId),
    getFrequentSettings(supabase, userId).catch(() => null),
  ]);
  return { list, days: settings?.days ?? 30 };
}, FREQUENT_CACHE_MS);

export function loadFrequent(dealerId: string, userId: string): Promise<FrequentData> {
  return cache.get(`${dealerId}:${userId}`);
}

export function clearFrequentCache(): void {
  cache.clear();
}
