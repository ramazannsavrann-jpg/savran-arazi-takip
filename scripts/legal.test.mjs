import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { legalUrl } from '../packages/shared/src/legal.ts';
import { LEGAL_LANGS, loadTexts, PAGES, renderLegal } from './build-legal.mjs';

const texts = await loadTexts();
const read = (file) => readFileSync(`docs/magaza/${file}`, 'utf8');
const others = LEGAL_LANGS.slice(1);

describe('Bilgi sayfaları (gizlilik, KVKK, koşullar, destek)', () => {
  it.each(Object.keys(PAGES))('%s yayına hazır, iç bağlantılar var olan sayfalara gider', (file) => {
    const html = renderLegal(read(file), file, texts);
    expect(html).toContain('kvkk@aisaasavran.com');
    expect(html).not.toMatch(/\.md|\{\{|\[DOLDUR|undefined|standart sözleşme\W+kullanılır/);
    const known = new Set(['', 'hesap-sil', 'logo.png', ...Object.values(PAGES)]);
    for (const [, path] of html.matchAll(/href="\/([^"]*)"/g)) expect(known, path).toContain(path);
  });
  it('uygulamadaki bağlantılar yayınlanan sayfalara gider', () => {
    const paths = new Set(Object.values(PAGES).map((p) => `/${p}`));
    for (const l of LEGAL_LANGS)
      for (const k of ['privacy', 'terms', 'support'])
        expect(paths).toContain(new URL(legalUrl(k, l)).pathname);
  });
  // Hukuki metin bir dilde değişip ötekilerde unutulmasın.
  it.each(others)('%s: koşullar Türkçeyle aynı bölüm ve maddeleri taşır, Türkiye fiyatı yazmaz', (l) => {
    const shape = (md) => ({
      headings: md.match(/^## /gm).length,
      items: md.match(/^- /gm).length,
      bold: md.match(/^\*\*/gm).length,
    });
    expect(shape(read(`${l}/terms.md`))).toEqual(shape(read('kullanim-kosullari.md')));
    // Türkiye fiyatı yalnız Türkçe metinde durur (KARARLAR 114).
    expect(read(`${l}/terms.md`)).not.toMatch(/\d[.,]99\b/);
    expect(read('kullanim-kosullari.md')).toContain('599,99 TL, 3.299,99 TL ve 5.999,99 TL');
  });
  it.each(others.slice(1))('%s: gizlilik İngilizceyle aynı bölüm, madde ve tabloyu taşır', (l) => {
    const shape = (md) => [/^## /gm, /^ *- /gm, /^\|/gm].map((r) => md.match(r).length);
    expect(shape(read(`${l}/privacy.md`))).toEqual(shape(read('en/privacy.md')));
  });
  it('İngilizce gizlilik sayfası GDPR haklarını içerir (KARARLAR 84)', () => {
    const html = renderLegal(read('en/privacy.md'), 'en/privacy.md', texts);
    expect(html).toContain('<html lang="en">');
    expect(html).toMatch(/lodge a complaint/);
    expect(html).toContain('href="/gizlilik"');
  });
  it.each(LEGAL_LANGS)('%s destek sayfası Yardım sorularının hepsini içerir (ISTEKLER 41)', (l) => {
    const file = l === 'tr' ? 'destek.md' : `${l}/support.md`;
    const html = renderLegal(read(file), file, texts);
    const items = [...texts[l].help.dealer, ...texts[l].help.farmer].flatMap((s) => s.items);
    expect(html.match(/<details>/g)).toHaveLength(items.length);
    for (const i of items) expect(html).toContain(`<summary>${i.q}</summary>`);
  });
  it('doldurulmamış metin yayınlanmaz', () => {
    expect(() => renderLegal('# X\n[DOLDURULACAK: ad]', 'destek.md', texts)).toThrow();
  });
});

describe('Google Play paketi (KARARLAR 75)', () => {
  const load = () => {
    const require = createRequire(import.meta.url);
    delete require.cache[require.resolve('../apps/mobile/app.config.js')];
    const config = JSON.parse(readFileSync('apps/mobile/app.json', 'utf8')).expo;
    return require('../apps/mobile/app.config.js')({ config }).android;
  };
  const INSTALL = 'android.permission.REQUEST_INSTALL_PACKAGES';
  afterEach(() => delete process.env.EXPO_PUBLIC_STORE);

  it('Play paketinde APK kurma izni yok', () => {
    process.env.EXPO_PUBLIC_STORE = 'play';
    const a = load();
    expect(a.permissions).not.toContain(INSTALL);
    expect(a.blockedPermissions).toContain(INSTALL);
    expect(a.blockedPermissions).toContain('android.permission.SYSTEM_ALERT_WINDOW');
    expect(a.permissions).toContain('android.permission.ACCESS_FINE_LOCATION');
  });
  it('GitHub APK’sında izin durur (uygulama içi güncelleme)', () => {
    const a = load();
    expect(a.permissions).toContain(INSTALL);
    expect(a.blockedPermissions).not.toContain(INSTALL);
  });
  it('eas "production" Play paketidir (.aab)', () => {
    const { production } = JSON.parse(readFileSync('apps/mobile/eas.json', 'utf8')).build;
    expect(production.env.EXPO_PUBLIC_STORE).toBe('play');
    expect(production.android.buildType).toBe('app-bundle');
  });
});
