/** Üye numarası biçimi: ST000001 (veritabanında sequence ile üretilir). */
export const MEMBER_NUMBER_PATTERN = /^ST\d{6,}$/;

export function formatMemberNumber(seq: number): string {
  if (!Number.isInteger(seq) || seq < 1) {
    throw new RangeError('Geçersiz sıra numarası');
  }
  return 'ST' + String(seq).padStart(6, '0');
}

export function isMemberNumber(value: string): boolean {
  return MEMBER_NUMBER_PATTERN.test(value.trim().toUpperCase());
}
