import { describe, expect, it } from 'vitest';
import { formatLinkCode, linkCodeAppUrl, linkCodeUrl, normalizeLinkCode } from './link';

describe('bağlantı kodu', () => {
  it.each([
    ['4829', '4829'],
    [' 48 29 ', '4829'],
    ['48-29', '4829'],
    ['482', null],
    ['48291', null],
    ['', null],
    [null, null],
  ] as const)('%s → %s', (input, expected) => {
    expect(normalizeLinkCode(input)).toBe(expected);
  });
  it('okunaklı yazım', () => expect(formatLinkCode('4829')).toBe('4 8 2 9'));
  it('bağlantılar', () => {
    expect(linkCodeUrl('48 29')).toBe('https://arazi.aisaasavran.com/baglan?kod=4829');
    expect(linkCodeAppUrl('4829')).toBe('savranarazi://baglan?kod=4829');
  });
});
