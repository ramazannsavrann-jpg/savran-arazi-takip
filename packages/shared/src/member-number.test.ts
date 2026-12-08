import { describe, expect, it } from 'vitest';
import { formatMemberNumber, isMemberNumber, parseMemberNoInput } from './member-number';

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
  it('yazılan numarayı düzeltir (yönetici araması)', () => {
    expect(parseMemberNoInput('ST000012')).toBe('ST000012');
    expect(parseMemberNoInput('st12')).toBe('ST000012');
    expect(parseMemberNoInput(' ST 000 012 ')).toBe('ST000012');
    expect(parseMemberNoInput('12')).toBe('ST000012');
    expect(parseMemberNoInput('ST1234567')).toBe('ST1234567');
    expect(parseMemberNoInput('')).toBeNull();
    expect(parseMemberNoInput('ST')).toBeNull();
    expect(parseMemberNoInput('0')).toBeNull();
    expect(parseMemberNoInput('ST12a')).toBeNull();
    expect(parseMemberNoInput('ahmet')).toBeNull();
  });
});
