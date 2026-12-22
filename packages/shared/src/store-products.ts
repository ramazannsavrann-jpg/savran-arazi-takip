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

export type StoreSaving = { freeMonths: number } | { percent: number };

/**
 * Aylık alıma göre kazanç; mağazanın o ülkede verdiği gerçek fiyatlardan hesaplanır (ülkeden ülkeye değişir).
 * Olduğundan büyük gösterilmez: yüzde aşağı yuvarlanır, "ay bedava" yalnız kuruş farkıyla tam aya denk gelince yazılır.
 */
export function storeSaving(
  kind: StorePlanKind,
  price: number | null | undefined,
  monthlyPrice: number | null | undefined,
): StoreSaving | null {
  if (kind === 'monthly' || !price || !monthlyPrice) return null;
  const months = kind === 'yearly' ? 12 : 6;
  const saved = months - price / monthlyPrice;
  const whole = Math.round(saved);
  if (whole >= 1 && Math.abs(saved - whole) <= 0.01) return { freeMonths: whole };
  const percent = Math.floor((saved / months) * 100);
  return percent >= 1 ? { percent } : null;
}
