import { tr } from '@savran/i18n';
import { describe, expect, it } from 'vitest';
import {
  joinCrops,
  MAX_CROP_TEXT,
  splitCrops,
  directionsUrls,
  formatAccuracy,
  formatTrDate,
  formatTrDateOfTimestamp,
  isValidLocation,
  parseDecare,
  parseTrDate,
} from './field';

describe('parseDecare', () => {
  it.each([
    ['5', 5],
    ['5,5', 5.5],
    ['5.5', 5.5],
    [' 12,25 ', 12.25],
    ['1.250', 1250],
    ['1.250,5', 1250.5],
  ])('%s → %s', (input, n) => expect(parseDecare(input)).toBe(n));
  it.each(['', '0', '-3', 'abc', '5,5,5'])('geçersiz: %s', (input) => expect(parseDecare(input)).toBeNull());
});

describe('parseTrDate / formatTrDate', () => {
  it.each([
    ['7.12.2026', '2026-12-07'],
    ['07/12/2026', '2026-12-07'],
    ['1-3-2027', '2027-03-01'],
  ])('%s → %s', (input, iso) => expect(parseTrDate(input)).toBe(iso));
  it.each(['31.02.2026', '12.2026', '7.12.26', '7.13.2026', '1.1.1990'])('geçersiz: %s', (input) =>
    expect(parseTrDate(input)).toBeNull(),
  );
  it('ISO → Türkçe', () => {
    expect(formatTrDate('2026-12-07')).toBe('7.12.2026');
    expect(formatTrDate(null)).toBe('');
  });
});

describe('formatAccuracy', () => {
  it.each([
    [7.6, '± 8 m'],
    [0.2, '± 1 m'],
    [35, '± 35 m'],
    [1240, '± 1,2 km'],
  ])('%s → %s', (m, text) => expect(formatAccuracy(m)).toBe(text));
  it('boş', () => expect(formatAccuracy(null)).toBe(''));
});

describe('directionsUrls', () => {
  it('Google, Google (iOS) ve Apple adresleri', () => {
    const u = directionsUrls(36.884123, 30.7125);
    expect(u.google).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=36.884123,30.712500&travelmode=driving',
    );
    expect(u.googleIos).toBe('comgooglemaps://?daddr=36.884123,30.712500&directionsmode=driving');
    expect(u.apple).toBe('maps://?daddr=36.884123,30.712500&dirflg=d');
  });
});

describe('isValidLocation', () => {
  it('geçerli / geçersiz', () => {
    expect(isValidLocation(36.88, 30.71)).toBe(true);
    expect(isValidLocation(0, 0)).toBe(false);
    expect(isValidLocation(91, 30)).toBe(false);
  });
});

describe('formatTrDateOfTimestamp (İstanbul günü)', () => {
  it.each([
    ['2026-12-07T22:30:00Z', '8.12.2026'],
    ['2026-12-07T20:59:59Z', '7.12.2026'],
    ['2026-12-07T21:00:00+00:00', '8.12.2026'],
    ['2026-12-31T21:15:00.123456+00:00', '1.1.2027'],
  ])('%s → %s', (ts, text) => expect(formatTrDateOfTimestamp(ts)).toBe(text));
  it('boş / geçersiz', () => {
    expect(formatTrDateOfTimestamp(null)).toBe('');
    expect(formatTrDateOfTimestamp('abc')).toBe('');
  });
});

describe('çoklu ürün (ISTEKLER 28)', () => {
  it('virgülle ayırır, boşluk ve tekrarı temizler', () => {
    expect(splitCrops(' Patlıcan, hıyar ,  , HIYAR,Domates ')).toEqual(['Patlıcan', 'hıyar', 'Domates']);
    expect(splitCrops(null)).toEqual([]);
    expect(splitCrops('Domates')).toEqual(['Domates']);
  });
  it('ürün sayısını sınırlamaz; hızlı seçimdeki ürünlerin hepsi alana sığar', () => {
    expect(joinCrops(['Patlıcan', 'Hıyar'])).toBe('Patlıcan, Hıyar');
    expect(joinCrops(['A', 'B', 'C', 'D'])).toBe('A, B, C, D');
    expect(joinCrops([...tr.fields.cropSuggestions]).length).toBeLessThanOrEqual(MAX_CROP_TEXT);
    expect(joinCrops([])).toBe('');
  });
});
