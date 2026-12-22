import { describe, expect, it } from 'vitest';
import {
  boundsOf,
  DEFAULT_VISIT_SETTINGS,
  distanceKm,
  matchesVisitFilter,
  MAX_ROUTE_STOPS,
  orderStops,
  routeUrl,
  textColorOn,
  validVisitDays,
  VISIT_PALETTE,
  visitPin,
  visitTone,
  visitToneRange,
  visitToneTextColor,
} from './map';

describe('harita', () => {
  it('yuvarlağın içinde gün sayısı; açık renkte koyu yazı', () => {
    const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
    const pin = (at: string | null) => visitPin(at, DEFAULT_VISIT_SETTINGS, 'Hiç');
    expect(pin(ago(0))).toEqual({ color: '#1769D2', text: '0', textColor: '#FFFFFF' });
    expect(pin(ago(10))).toEqual({ color: '#F2B705', text: '10', textColor: '#102A43' });
    expect(pin(ago(120))).toEqual({ color: '#D62828', text: '120', textColor: '#FFFFFF' });
    expect(pin(null)).toEqual({ color: '#2B2B2B', text: 'Hiç', textColor: '#FFFFFF' });
    expect(VISIT_PALETTE.filter((c) => textColorOn(c) !== '#FFFFFF')).toEqual(['#F2B705']);
  });

  it('ziyaret rengi', () => {
    expect(visitTone({ kind: 'never' })).toBe('never');
    expect(visitTone({ kind: 'today' })).toBe('recent');
    expect(visitTone({ kind: 'days', days: 6 })).toBe('recent');
    expect(visitTone({ kind: 'days', days: 7 })).toBe('warn');
    expect(visitTone({ kind: 'days', days: 14 })).toBe('warn');
    expect(visitTone({ kind: 'days', days: 15 })).toBe('long');
  });

  it('bayinin gün sınırı: 15 yazan → 16. gün sarı; 12 yazan → 13. gün sarı', () => {
    const s15 = { ...DEFAULT_VISIT_SETTINGS, recentDays: 15, warnDays: 30 };
    expect(visitTone({ kind: 'days', days: 15 }, s15)).toBe('recent');
    expect(visitTone({ kind: 'days', days: 16 }, s15)).toBe('warn');
    expect(visitTone({ kind: 'days', days: 30 }, s15)).toBe('warn');
    expect(visitTone({ kind: 'days', days: 31 }, s15)).toBe('long');
    const s12 = { ...DEFAULT_VISIT_SETTINGS, recentDays: 12, warnDays: 20 };
    expect(visitTone({ kind: 'days', days: 13 }, s12)).toBe('warn');
    expect(visitToneRange('warn', s12)).toEqual([13, 20]);
    expect(visitToneRange('long', s12)).toEqual([21, null]);
    expect(visitToneRange('never', s12)).toBeNull();
    expect(visitTone({ kind: 'yesterday' }, { ...DEFAULT_VISIT_SETTINGS, recentDays: 1, warnDays: 2 })).toBe(
      'recent',
    );
  });

  it('ziyaret süzgeci', () => {
    expect(matchesVisitFilter('recent', 'over')).toBe(false);
    expect(matchesVisitFilter('warn', 'over')).toBe(true);
    expect(matchesVisitFilter('never', 'over')).toBe(true);
    expect(matchesVisitFilter('warn', 'long')).toBe(false);
    expect(matchesVisitFilter('long', 'long')).toBe(true);
    expect(matchesVisitFilter('recent', 'all')).toBe(true);
    expect(visitToneTextColor('warn', DEFAULT_VISIT_SETTINGS)).toBe('#8A6100');
  });

  it('gün sınırı doğrulama', () => {
    expect(validVisitDays(6, 14)).toBe(true);
    expect(validVisitDays(15, 15)).toBe(false);
    expect(validVisitDays(0, 5)).toBe(false);
    expect(validVisitDays(10, 731)).toBe(false);
    expect(validVisitDays(2.5, 5)).toBe(false);
  });

  it('mesafe: Antalya → Alanya ~115 km', () => {
    const d = distanceKm({ lat: 36.8969, lng: 30.7133 }, { lat: 36.5438, lng: 31.9998 });
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(125);
  });

  it('en yakından başlayarak sıralar', () => {
    const a = { id: 'a', lat: 36.9, lng: 30.7 };
    const b = { id: 'b', lat: 36.9, lng: 30.9 };
    const c = { id: 'c', lat: 36.9, lng: 30.8 };
    expect(orderStops([b, a, c], { lat: 36.9, lng: 30.6 }).map((x) => x.id)).toEqual(['a', 'c', 'b']);
    expect(orderStops([b, a, c]).map((x) => x.id)).toEqual(['b', 'c', 'a']);
    expect(orderStops([])).toEqual([]);
  });

  it('çok duraklı Google Haritalar bağlantısı (başlangıç yok → telefonun konumu)', () => {
    expect(
      routeUrl([
        { lat: 36.9, lng: 30.7 },
        { lat: 36.91, lng: 30.71 },
        { lat: 36.92, lng: 30.72 },
      ]),
    ).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=36.920000%2C30.720000&travelmode=driving' +
        '&waypoints=36.900000%2C30.700000%7C36.910000%2C30.710000',
    );
  });

  it('tek durak: ara durak yok; sınır aşılırsa hata', () => {
    expect(routeUrl([{ lat: 1, lng: 2 }])).not.toContain('waypoints');
    expect(() => routeUrl([])).toThrow();
    expect(() => routeUrl(Array.from({ length: MAX_ROUTE_STOPS + 1 }, () => ({ lat: 1, lng: 2 })))).toThrow();
  });

  it('sınır kutusu', () => {
    expect(boundsOf([])).toBeNull();
    expect(
      boundsOf([
        { lat: 1, lng: 2 },
        { lat: 3, lng: -1 },
      ]),
    ).toEqual([
      [-1, 1],
      [2, 3],
    ]);
  });
});
