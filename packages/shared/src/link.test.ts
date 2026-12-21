import { describe, expect, it } from 'vitest';
import {
  APP_STORE_URL,
  formatLinkCode,
  linkCodeAppUrl,
  linkCodeIntentUrl,
  linkCodeUrl,
  normalizeLinkCode,
  PLAY_STORE_URL,
} from './link';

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

describe('QR uygulamayı açar (ISTEKLER 33)', () => {
  it('Android intent adresi: kod ekranı, paket, yüklü değilse aynı sayfaya döner', () => {
    expect(linkCodeIntentUrl('48 29')).toBe(
      'intent://baglan?kod=4829#Intent;scheme=savranarazi;package=com.aisaasavran.arazitakip;' +
        'S.browser_fallback_url=https%3A%2F%2Farazi.aisaasavran.com%2Fbaglan%3Fkod%3D4829%26uygulama%3Dyok;end',
    );
  });
  it('mağaza bağlantıları', () => {
    expect(PLAY_STORE_URL).toBe('https://play.google.com/store/apps/details?id=com.aisaasavran.arazitakip');
    expect(APP_STORE_URL).toMatch(/^https:\/\/apps\.apple\.com\/app\/id\d+$/);
  });
});
