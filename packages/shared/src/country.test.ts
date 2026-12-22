import { countryList, countryName } from '@savran/i18n';
import { describe, expect, it } from 'vitest';
import { showsPesticides } from './country';
import { cleanPhone, isValidPhone } from './dealer';

describe('ülke', () => {
  it('İlaç Bilgisi bayinin ülkesine göre', () => {
    expect(showsPesticides(['TR'], 'DE')).toBe(true);
    expect(showsPesticides(['DE'], 'TR')).toBe(false);
    expect(showsPesticides(['DE', 'TR'], null)).toBe(true);
    expect(showsPesticides([], 'DE')).toBe(false);
    expect(showsPesticides([], null)).toBe(true);
  });
  it('yurt dışı telefonu bozulmaz', () => {
    expect(cleanPhone(' 512 555 1234 ', 'US')).toBe('512 555 1234');
    expect(cleanPhone('5325556677', 'TR')).toBe('0532 555 66 77');
    expect(isValidPhone('91234567', 'SG')).toBe(true);
    expect(isValidPhone('91234567')).toBe(false);
    expect(isValidPhone('12345', 'SG')).toBe(false);
  });
  it('ülke adları Türkçe sıralı', () => {
    expect(countryName('TR')).toBe('Türkiye');
    expect(countryName('DE', 'en')).toBe('Germany');
    const names = countryList().map((c) => c.name);
    expect(names.length).toBeGreaterThan(240);
    expect(names.indexOf('Çekya')).toBeLessThan(names.indexOf('Danimarka'));
  });
});
