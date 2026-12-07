/** Bayi başvurusu ve çalışan yönetimi için ortak doğrulama ve hata eşleme (mobil + web). */

export const DEALER_ERROR_KEYS = [
  'not_signed_in',
  'already_member',
  'name_required',
  'phone_required',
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

/** Telefon: rakamlar; Türkiye için en az 10 hane (0555… veya 555…). */
export function phoneDigits(input: string): string {
  return input.replace(/\D/g, '');
}
export function isValidPhone(input: string): boolean {
  const d = phoneDigits(input);
  return d.length >= 10 && d.length <= 13;
}

/** " st000012 " → "ST000012"; geçersizse null. */
export function normalizeMemberNo(input: string): string | null {
  const v = input.replace(/\s/g, '').toUpperCase();
  return /^ST\d{6,}$/.test(v) ? v : null;
}
