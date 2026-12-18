import { describe, expect, it } from 'vitest';
import { REALTIME_IN_LIMIT, realtimeInFilter } from './linking';

describe('realtimeInFilter', () => {
  it('tekrarsız ve sıralı "in" filtresi kurar', () => {
    expect(realtimeInFilter('farmer_id', ['b', 'a', 'b'])).toBe('farmer_id=in.(a,b)');
  });
  it('tek değerde de in kullanır', () => {
    expect(realtimeInFilter('dealer_id', ['x'])).toBe('dealer_id=in.(x)');
  });
  it('boş listede filtre yok', () => {
    expect(realtimeInFilter('farmer_id', [])).toBeUndefined();
  });
  it('sınırı aşan listede filtre yok', () => {
    const ids = Array.from({ length: REALTIME_IN_LIMIT + 1 }, (_, i) => `id${i}`);
    expect(realtimeInFilter('farmer_id', ids)).toBeUndefined();
    expect(realtimeInFilter('farmer_id', ids.slice(0, REALTIME_IN_LIMIT))).toMatch(/^farmer_id=in\./);
  });
});
