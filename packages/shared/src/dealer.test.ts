import { describe, expect, it } from 'vitest';
import { dealerErrorKey, formatPhoneTr, isValidPhone, normalizeMemberNo } from './dealer';

describe('dealerErrorKey', () => {
  it.each([
    ['member_not_found', 'member_not_found'],
    ['already_member', 'already_member'],
    ['not_owner', 'not_owner'],
    ['Failed to fetch', 'network'],
    ['beklenmeyen hata', 'unknown'],
  ])('%s → %s', (message, key) => {
    expect(dealerErrorKey({ message })).toBe(key);
  });
  it('boş hata → unknown', () => expect(dealerErrorKey(null)).toBe('unknown'));
});

describe('isValidPhone', () => {
  it.each(['0555 111 22 33', '5551112233', '+90 555 111 22 33'])('geçerli: %s', (p) => {
    expect(isValidPhone(p)).toBe(true);
  });
  it.each(['', '123', '0555 111'])('geçersiz: %s', (p) => expect(isValidPhone(p)).toBe(false));
});

describe('normalizeMemberNo', () => {
  it('boşluk ve küçük harf düzeltilir', () => expect(normalizeMemberNo(' st000012 ')).toBe('ST000012'));
  it('ST 000 012 de olur', () => expect(normalizeMemberNo('ST 000 012')).toBe('ST000012'));
  it.each(['', 'ST12', '000012', 'AB000012'])('geçersiz: %s', (v) => expect(normalizeMemberNo(v)).toBeNull());
});

describe('formatPhoneTr (KARARLAR 74)', () => {
  it.each([
    ['05325556677', '0532 555 66 77'],
    ['0532 555 66 77', '0532 555 66 77'],
    ['5325556677', '0532 555 66 77'],
    ['+90 532 555 66 77', '0532 555 66 77'],
    ['(0532) 555-66-77', '0532 555 66 77'],
    [' 123 ', '123'],
  ])('%s → %s', (input, out) => {
    expect(formatPhoneTr(input)).toBe(out);
  });
});
