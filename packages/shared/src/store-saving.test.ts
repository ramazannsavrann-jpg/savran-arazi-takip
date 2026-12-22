import { expect, it } from 'vitest';
import { storeSaving } from './store-products';

it('kazanç mağaza fiyatından hesaplanır, abartılmaz', () => {
  // Türkiye, ABD, avro (App Store Connect, 2026-12-22)
  expect(storeSaving('yearly', 11999.99, 1199.99)).toEqual({ freeMonths: 2 });
  expect(storeSaving('halfyear', 6599.99, 1199.99)).toEqual({ percent: 8 });
  expect(storeSaving('yearly', 209.99, 20.99)).toEqual({ freeMonths: 2 });
  expect(storeSaving('halfyear', 115.99, 20.99)).toEqual({ percent: 7 });
  expect(storeSaving('halfyear', 129.99, 22.99)).toEqual({ percent: 5 });
  expect(storeSaving('yearly', 240, 20)).toBeNull();
  expect(storeSaving('monthly', 20, 20)).toBeNull();
  expect(storeSaving('yearly', null, 20)).toBeNull();
});
