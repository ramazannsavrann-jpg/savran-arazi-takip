import { describe, expect, it } from 'vitest';
import { boundsOf, distanceKm, MAX_ROUTE_STOPS, orderStops, routeUrl, visitTone } from './map';

describe('harita', () => {
  it('ziyaret rengi', () => {
    expect(visitTone({ kind: 'never' })).toBe('never');
    expect(visitTone({ kind: 'today' })).toBe('recent');
    expect(visitTone({ kind: 'days', days: 29 })).toBe('recent');
    expect(visitTone({ kind: 'days', days: 30 })).toBe('stale');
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
