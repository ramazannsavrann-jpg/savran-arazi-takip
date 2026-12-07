import { describe, expect, it } from 'vitest';
import { farmerSearch, phoneKey } from './farmer';

describe('phoneKey (SQL private.phone_key ile aynı)', () => {
  it.each([
    ['0555 111 22 33', '5551112233'],
    ['+90 (555) 111-2233', '5551112233'],
    ['5551112233', '5551112233'],
    ['', null],
    [null, null],
  ])('%s → %s', (input, key) => {
    expect(phoneKey(input)).toBe(key);
  });
});

describe('farmerSearch', () => {
  it('boş → hepsi', () => expect(farmerSearch('   ')).toEqual({ kind: 'all' }));
  it('ad: Türkçe karaktersiz', () =>
    expect(farmerSearch('Şükrü')).toEqual({ kind: 'name', pattern: '%sukru%' }));
  it('ad: büyük İ', () => expect(farmerSearch('İSMAİL')).toEqual({ kind: 'name', pattern: '%ismail%' }));
  it('telefon: baştaki 0 atılır', () =>
    expect(farmerSearch('0555 11')).toEqual({ kind: 'phone', pattern: '%55511%' }));
  it('telefon: +90 atılır', () =>
    expect(farmerSearch('+90 532')).toEqual({ kind: 'phone', pattern: '%532%' }));
  it('kısa rakam ad gibi aranır', () =>
    expect(farmerSearch('12')).toEqual({ kind: 'name', pattern: '%12%' }));
  it('LIKE özel karakterleri kaçırılır', () =>
    expect(farmerSearch('a%b_c')).toEqual({ kind: 'name', pattern: '%a\\%b\\_c%' }));
});
