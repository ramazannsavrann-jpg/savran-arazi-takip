import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEGAL_LANGS } from './build-legal.mjs';

/** Mağaza metinleri (docs/magaza/magaza-metinleri.json): sınırlar App Store Connect ve Play Console'dan. */
const all = JSON.parse(
  readFileSync(new URL('../docs/magaza/magaza-metinleri.json', import.meta.url), 'utf8'),
);
const MAX = {
  name: 30,
  subtitle: 30,
  promotionalText: 170,
  keywords: 100,
  shortDescription: 80,
  description: 4000,
  whatsNew: 500,
};

describe('Mağaza metinleri', () => {
  it('7 dil', () => expect(Object.keys(all).sort()).toEqual([...LEGAL_LANGS].sort()));

  it.each(Object.keys(all))('%s: karakter sınırları', (l) => {
    const t = all[l];
    const long = Object.entries(MAX).filter(([k, n]) => !t[k] || [...t[k]].length > n);
    expect(long.map(([k]) => `${k}: ${[...(t[k] ?? '')].length}`)).toEqual([]);
    expect([...t.subscriptionGroup].length).toBeLessThanOrEqual(30);
    for (const s of Object.values(t.subscriptions)) {
      expect([...s.name].length).toBeLessThanOrEqual(30);
      expect([...s.description].length, s.description).toBeLessThanOrEqual(45);
    }
  });

  it.each(Object.keys(all))('%s: ifadeler', (l) => {
    const t = all[l];
    const text = JSON.stringify(t);
    // Apple 2.3.10: başka platformun adı geçmez.
    expect(text).not.toMatch(/google|android|play store/i);
    expect(text).not.toMatch(/reçete|ziraat danışmanı|bidon/i);
    // Fiyat ülkeye göre değişir; mağaza gösterir.
    expect(text).not.toMatch(/\d\s?(TL|₺|USD|€)|\$\d/);
    expect(t.description).toContain(t.privacyUrl);
    expect(t.description).toMatch(/\/(kosullar|terms)$/m);
    if (l !== 'tr') expect(text).not.toMatch(/bku\.tarimorman/);
  });
});
