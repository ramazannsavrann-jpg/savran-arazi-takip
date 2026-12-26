import { beforeAll, describe, expect, it } from 'vitest';
import { headTags, HIDE_SCRIPT, loadLanding, renderPage, sitemap, structuredData } from './build-landing.mjs';

const SHELL =
  '<!doctype html>\n<html lang="tr"><head><title>x</title><!--tanitim-ust: y--></head><body><div id="root"></div></body></html>';
let m;
beforeAll(async () => {
  m = await loadLanding();
}, 60000);

describe('tanıtım sayfası', () => {
  it('her dilde yazılar JavaScript olmadan HTML’in içinde', () => {
    for (const l of Object.keys(m.landing)) {
      const html = renderPage(SHELL, l, m);
      const t = m.landingText(l);
      const text = html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
      expect(html).toContain(`<html lang="${l}">`);
      for (const s of [t.title, t.login, t.noAccount, t.signUp, t.iphone, t.android, t.free])
        expect(text, l).toContain(s);
      for (const [q, a] of t.faq) {
        expect(text, l).toContain(q);
        expect(text, l).toContain(a);
      }
      expect(html).toContain('href="/#/giris"');
      expect(html).toContain('href="/#/hesap-ac"');
    }
  });

  it('fiyat yazmaz (Ramazan, 2026-12-26)', () => {
    for (const l of Object.keys(m.landing))
      expect(JSON.stringify([m.landing[l], structuredData(l, m)])).not.toMatch(
        /799|4\.399|\bTL\b|₺|USD|\$\s?\d|"price"/,
      );
  });

  it('ücretsiz dönem: 3 Şubat 2027’den sonra yalnız "ilk 7 gün"', () => {
    const before = m.landingText('tr', Date.UTC(2027, 1, 2, 20, 59));
    const after = m.landingText('tr', Date.UTC(2027, 1, 2, 21));
    expect(before.free).toContain('2 Şubat 2027');
    expect(before.faq[0][1]).toContain('2 Şubat 2027');
    expect(JSON.stringify([after.free, after.faq])).not.toContain('2027');
    expect(after.free).toContain('7 gün');
    // Türkiye'ye özel tarih öteki dillerde yazmaz.
    for (const l of ['en', 'es', 'de', 'fr', 'pt', 'it'])
      expect(JSON.stringify(m.landingText(l, 0))).not.toContain('2027');
  });

  it('çeviriler eksiksiz, Türkçe yazı kalmamış', () => {
    const base = { ...m.landing.tr };
    delete base.freeEarly;
    delete base.faqEarly;
    for (const [l, t] of Object.entries(m.landing)) {
      if (l === 'tr') continue;
      expect(Object.keys(t).sort(), l).toEqual(Object.keys(base).sort());
      for (const k of ['pins', 'rows', 'screens', 'faq'])
        expect(t[k], `${l}.${k}`).toHaveLength(base[k].length);
      expect(JSON.stringify(t), l).not.toMatch(/[ğışİĞŞ]/);
    }
  });

  it('başlık, dil eşleri, paylaşım kartı ve yapılandırılmış bilgi', () => {
    const tags = headTags('en', m);
    expect(tags).toContain('rel="canonical" href="https://arazi.aisaasavran.com/en/"');
    expect(tags).toContain('hreflang="tr" href="https://arazi.aisaasavran.com/"');
    expect(tags).toContain('/tanitim/paylasim-en.jpg');
    const [app, faq] = structuredData('tr', m)['@graph'];
    expect(app.name).toBe('Savran Arazi Takip');
    expect(app.offers).toBeUndefined();
    expect(faq.mainEntity).toHaveLength(m.landing.tr.faq.length);
    expect(sitemap(m)).toContain('<loc>https://arazi.aisaasavran.com/destek</loc>');
  });

  it('oturum ya da panel adresi varsa hazır tanıtım gizlenir', () => {
    const hidden = (pathname, { hash = '', search = '', keys = [] } = {}) => {
      let on = false;
      const store = Object.fromEntries(keys.map((k) => [k, '1']));
      new Function('location', 'localStorage', 'document', HIDE_SCRIPT)({ pathname, hash, search }, store, {
        documentElement: { classList: { add: () => (on = true) } },
      });
      return on;
    };
    expect(hidden('/')).toBe(false);
    expect(hidden('/en/')).toBe(false);
    expect(hidden('/baglan')).toBe(true);
    expect(hidden('/', { hash: '#/giris' })).toBe(true);
    expect(hidden('/', { search: '?code=1' })).toBe(true);
    expect(hidden('/', { keys: ['sb-abc-auth-token'] })).toBe(true);
  });
});
