import { describe, expect, it } from 'vitest';
import {
  amountPerDecareParts,
  formatAmountPerDecare,
  formatArea,
  formatNumberTr,
  isAmountUnit,
  parseNumberTr,
} from './format';

describe('formatNumberTr', () => {
  it.each([
    [2, '2'],
    [2.5, '2,5'],
    [37.5, '37,5'],
    [37.5, '37,5'],
    [2.675, '2,68'],
    [0.1 + 0.2, '0,3'],
    [0.25, '0,25'],
    [1250, '1.250'],
    [1250.75, '1.250,75'],
    [1000000, '1.000.000'],
    [2.0, '2'],
    [1.005, '1,01'],
    [0.001, '0'],
    [-3.5, '-3,5'],
  ])('%s → %s', (input, expected) => {
    expect(formatNumberTr(input)).toBe(expected);
  });

  it('sonsuz değeri reddeder', () => {
    expect(() => formatNumberTr(Number.NaN)).toThrow();
    expect(() => formatNumberTr(Infinity)).toThrow();
  });
});

describe('formatAmountPerDecare (yalnız dekara miktar)', () => {
  it.each([
    [2, 'kg', '2 KG/dekar'],
    [2.5, 'kg', '2,5 KG/dekar'],
    [3, 'kg', '3 KG/dekar'],
    [1.5, 'L', '1,5 L/dekar'],
    [0.25, 'L', '0,25 L/dekar'],
    [500, 'g', '500 gr/dekar'],
  ] as const)('%s %s → %s', (amount, unit, expected) => {
    expect(formatAmountPerDecare(amount, unit)).toBe(expected);
  });

  it('büyük gösterim için parçalara ayırır', () => {
    expect(amountPerDecareParts(2.5, 'kg')).toEqual({ main: '2,5 KG', suffix: '/dekar' });
  });

  it('sıfır ve negatif miktarı reddeder', () => {
    expect(() => formatAmountPerDecare(0, 'kg')).toThrow();
    expect(() => formatAmountPerDecare(-1, 'kg')).toThrow();
  });
});

describe('formatArea', () => {
  it('dekar yazar', () => {
    expect(formatArea(5)).toBe('5 dekar');
    expect(formatArea(5, true)).toBe('5 da');
    expect(formatArea(2.5, true)).toBe('2,5 da');
  });
});

describe('parseNumberTr', () => {
  it.each([
    ['2,5', 2.5],
    ['2', 2],
    [' 37,5 ', 37.5],
    ['1.250', 1250],
    ['1.250,75', 1250.75],
    ['0,25', 0.25],
  ])('%s → %s', (input, expected) => {
    expect(parseNumberTr(input)).toBe(expected);
  });

  it.each(['', 'abc', '2,5,5', '1.25', '2.', ',5', '-'])('%s geçersiz', (input) => {
    expect(parseNumberTr(input)).toBeNull();
  });
});

describe('isAmountUnit', () => {
  it('yalnız izinli birimler', () => {
    expect(isAmountUnit('kg')).toBe(true);
    expect(isAmountUnit('L')).toBe(true);
    expect(isAmountUnit('ton')).toBe(false);
  });
});
