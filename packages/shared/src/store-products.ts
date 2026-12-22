import type { SubscriptionKind } from './subscription';

/**
 * Mağaza abonelik paketleri (KARARLAR 82): iki mağazada aynı kimlik. Fiyatı mağaza gösterir, kodda fiyat yoktur.
 * Sunucudaki eşi: supabase/functions/abonelik/core.ts (PRODUCTS; test ikisini karşılaştırır).
 */
export type StorePlanKind = Extract<SubscriptionKind, 'monthly' | 'halfyear' | 'yearly'>;
export const STORE_PLANS: readonly { id: string; kind: StorePlanKind }[] = [
  { id: 'com.aisaasavran.arazitakip.aylik', kind: 'monthly' },
  { id: 'com.aisaasavran.arazitakip.altiaylik', kind: 'halfyear' },
  { id: 'com.aisaasavran.arazitakip.yillik', kind: 'yearly' },
];
