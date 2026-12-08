import { istanbulToday } from './plan';

/**
 * Ziyaret takibi: son ziyaretten bu yana kaç gün geçti (İstanbul takvim günü; saat değil).
 * Gece 23:50'de yapılan ziyaret ertesi sabah "Dün" sayılır.
 */
export type VisitAge =
  { kind: 'never' } | { kind: 'today' } | { kind: 'yesterday' } | { kind: 'days'; days: number };

/** Uzun süredir gidilmeyen sınırı (gün). */
export const STALE_VISIT_DAYS = 30;

export function visitAge(lastVisitAt: string | null | undefined, now: Date = new Date()): VisitAge {
  if (!lastVisitAt) return { kind: 'never' };
  const ms = Date.parse(lastVisitAt);
  if (!Number.isFinite(ms)) return { kind: 'never' };
  const today = Date.parse(`${istanbulToday(now)}T00:00:00Z`);
  const day = Date.parse(`${istanbulToday(new Date(ms))}T00:00:00Z`);
  const days = Math.max(0, Math.round((today - day) / 86_400_000));
  if (days === 0) return { kind: 'today' };
  if (days === 1) return { kind: 'yesterday' };
  return { kind: 'days', days };
}

/** Uyarı rengi için: hiç gidilmemiş veya sınırdan eski. */
export function isVisitStale(age: VisitAge, limit = STALE_VISIT_DAYS): boolean {
  return age.kind === 'never' || (age.kind === 'days' && age.days >= limit);
}
