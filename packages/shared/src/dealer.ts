/** Bayi başvurusu ve çalışan yönetimi için ortak doğrulama ve hata eşleme (mobil + web). */

export const DEALER_ERROR_KEYS = [
  'not_signed_in',
  'already_member',
  'name_required',
  'phone_required',
  'country_required',
  'not_admin',
  'dealer_not_found',
  'not_pending',
  'not_owner',
  'dealer_not_active',
  'member_no_invalid',
  'member_not_found',
  'cannot_add_self',
  'member_of_other_dealer',
  'already_employee',
  'employee_not_found',
  'cannot_remove_owner',
  'owner_only',
  'already_invited',
  'too_many_pending',
  'too_many_attempts',
  'invitation_not_found',
  'network',
  'unknown',
] as const;
export type DealerErrorKey = (typeof DEALER_ERROR_KEYS)[number];

/** Sunucu fonksiyonlarının fırlattığı anahtarı (ör. "member_not_found") ekran anahtarına çevirir. */
export function dealerErrorKey(
  error: { message?: string; name?: string } | null | undefined,
): DealerErrorKey {
  const message = (error?.message ?? '').trim();
  if ((DEALER_ERROR_KEYS as readonly string[]).includes(message)) return message as DealerErrorKey;
  if (error?.name === 'AuthRetryableFetchError' || /network|failed to fetch|fetch failed/i.test(message)) {
    return 'network';
  }
  return 'unknown';
}

/**
 * Türk telefonunu okunur biçime çevirir: "05325556677", "+90 532 555 66 77", "5325556677" → "0532 555 66 77".
 * Tanınmayan biçim olduğu gibi (kırpılmış) kalır. (Müşteri gözüyle inceleme, 2026-12-15; KARARLAR 74.)
 */
export function formatPhoneTr(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('90')) d = d.slice(2);
  if (d.length === 10 && !d.startsWith('0')) d = '0' + d;
  if (d.length !== 11 || !d.startsWith('0')) return input.trim();
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
}

/** Telefon: rakamlar; Türkiye için en az 10 hane (0555… veya 555…). */
export function phoneDigits(input: string): string {
  return input.replace(/\D/g, '');
}
/** Yurt dışında kısa numaralar olabilir (sunucudaki kural da 6 hane); çiftçi tablosu en az 7 karakter ister. */
export function isValidPhone(input: string, country = 'TR'): boolean {
  const n = phoneDigits(input).length;
  return country === 'TR' ? n >= 10 && n <= 13 : n >= 7 && n <= 15;
}

/** Kaydederken: Türk numarası düzenlenir, başka ülkenin numarası yazıldığı gibi kalır. */
export function cleanPhone(input: string, country = 'TR'): string {
  return country === 'TR' ? formatPhoneTr(input) : input.trim();
}

/** " st000012 " → "ST000012"; geçersizse null. */
export function normalizeMemberNo(input: string): string | null {
  const v = input.replace(/\s/g, '').toUpperCase();
  return /^ST\d{6,}$/.test(v) ? v : null;
}
