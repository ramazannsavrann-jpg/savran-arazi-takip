import { describe, expect, it } from 'vitest';
import { isVisitStale, visitAge } from './visit';

const now = new Date('2026-12-08T09:00:00Z'); // İstanbul 12:00

describe('visitAge (İstanbul takvim günü)', () => {
  it.each([
    [null, { kind: 'never' }],
    ['bozuk', { kind: 'never' }],
    ['2026-12-08T06:00:00Z', { kind: 'today' }],
    ['2026-12-07T21:30:00Z', { kind: 'today' }], // İstanbul 8 Aralık 00:30
    ['2026-12-07T20:50:00Z', { kind: 'yesterday' }], // İstanbul 7 Aralık 23:50
    ['2026-12-06T10:00:00Z', { kind: 'days', days: 2 }],
    ['2026-11-08T10:00:00Z', { kind: 'days', days: 30 }],
    ['2027-01-01T10:00:00Z', { kind: 'today' }], // saat farkı / gelecek tarih → bugün
  ] as const)('%s → %o', (ts, expected) => {
    expect(visitAge(ts, now)).toEqual(expected);
  });

  it('uzun süredir gidilmeyen', () => {
    expect(isVisitStale({ kind: 'never' })).toBe(true);
    expect(isVisitStale({ kind: 'days', days: 6 })).toBe(false);
    expect(isVisitStale({ kind: 'days', days: 7 })).toBe(true);
    expect(isVisitStale({ kind: 'days', days: 10 }, 15)).toBe(false);
    expect(isVisitStale({ kind: 'today' })).toBe(false);
  });
});
