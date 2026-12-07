import { describe, expect, it } from 'vitest';
import { formatMemberNumber, isMemberNumber } from './member-number';

describe('üye numarası', () => {
  it('ST000001 biçimi', () => {
    expect(formatMemberNumber(1)).toBe('ST000001');
    expect(formatMemberNumber(123456)).toBe('ST123456');
    expect(formatMemberNumber(1234567)).toBe('ST1234567');
  });
  it('geçersiz sıra', () => {
    expect(() => formatMemberNumber(0)).toThrow();
    expect(() => formatMemberNumber(1.5)).toThrow();
  });
  it('doğrulama', () => {
    expect(isMemberNumber('ST000001')).toBe(true);
    expect(isMemberNumber('st000001')).toBe(true);
    expect(isMemberNumber('ST01')).toBe(false);
  });
});
