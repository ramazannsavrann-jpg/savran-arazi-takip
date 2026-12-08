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

/**
 * Yazılan üye numarasını "ST000012" biçimine getirir: "st12", "ST 000012", "12" kabul.
 * Rakam yoksa ya da başka karakter varsa null.
 */
export function parseMemberNoInput(input: string): string | null {
  const s = input.replace(/\s+/g, '').toUpperCase().replace(/^ST/, '');
  if (!/^\d{1,12}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 ? formatMemberNumber(n) : null;
}
