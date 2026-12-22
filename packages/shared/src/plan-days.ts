import { addDays } from './plan';

/** Planlar ekranının tarih seçimi: Tümü (yalnız İptal Edilenler) · Bugün · Dün · Tarih aralığı. */
export type PlanDaysKey = 'all' | 'today' | 'yesterday' | 'range';
export type PlanDays = { picked: PlanDaysKey; from: string; to: string };

/** Listelenecek ilk ve son gün (ikisi de dahil); null = bütün tarihler. */
export function planDayBounds(d: PlanDays, today: string): { from: string | null; to: string | null } {
  if (d.picked === 'all') return { from: null, to: null };
  if (d.picked === 'range') return { from: d.from, to: d.to };
  const day = d.picked === 'today' ? today : addDays(today, -1);
  return { from: day, to: day };
}

/** "Tarih aralığı" açılınca ekrandaki günden başlar (Tümü'nden gelince bugün); böylece liste değişmez. */
export function choosePlanDays(d: PlanDays, picked: PlanDaysKey, today: string): PlanDays {
  if (picked !== 'range' || d.picked === 'range') return { ...d, picked };
  const { from, to } = planDayBounds(d, today);
  return { picked, from: from ?? today, to: to ?? today };
}

/** İlk gün son günden sonraya alınırsa (ya da tersi) diğeri de aynı güne gelir; ters aralık oluşmaz. */
export const withFrom = (d: PlanDays, from: string): PlanDays => ({
  ...d,
  from,
  to: d.to < from ? from : d.to,
});
export const withTo = (d: PlanDays, to: string): PlanDays => ({
  ...d,
  to,
  from: d.from > to ? to : d.from,
});
