import { trFold } from './search';

/** Telefonun son 10 hanesi — veritabanındaki private.phone_key ile aynı kural. */
export function phoneKey(input: string | null | undefined): string | null {
  const digits = (input ?? '').replace(/\D/g, '');
  return digits ? digits.slice(-10) : null;
}

export type FarmerSearch =
  { kind: 'all' } | { kind: 'name'; pattern: string } | { kind: 'phone'; pattern: string };

/** LIKE desenindeki özel karakterleri kaçırır (% _ \). */
function escapeLike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Arama kutusundaki metinden sorgu: rakamsa telefon (en az 3 hane), değilse Türkçe karaktersiz ad.
 * "  " → hepsi; "sukru" → %sukru%; "0555 11" → %55511%
 */
export function farmerSearch(input: string): FarmerSearch {
  const text = input.trim();
  if (!text) return { kind: 'all' };
  const digits = text.replace(/\D/g, '');
  if (/^[\d\s()+-]+$/.test(text) && digits.length >= 3) {
    const key = digits.replace(/^(90|0)/, '');
    return { kind: 'phone', pattern: `%${escapeLike(key)}%` };
  }
  const folded = trFold(text);
  return folded ? { kind: 'name', pattern: `%${escapeLike(folded)}%` } : { kind: 'all' };
}
