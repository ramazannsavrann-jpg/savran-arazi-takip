import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { PAGES, renderLegal } from './build-legal.mjs';

describe('Bilgi sayfaları (gizlilik, KVKK, koşullar)', () => {
  it.each(Object.keys(PAGES))('%s yayına hazır', (file) => {
    const html = renderLegal(readFileSync(`docs/magaza/${file}`, 'utf8'), file);
    expect(html).toContain('kvkk@aisaasavran.com');
    expect(html).not.toMatch(/\.md|\[DOLDUR|standart sözleşme\W+kullanılır/);
  });
  it('İngilizce gizlilik sayfası İngilizce ve GDPR haklarını içerir (KARARLAR 84)', () => {
    const html = renderLegal(
      readFileSync('docs/magaza/privacy-policy-en.md', 'utf8'),
      'privacy-policy-en.md',
    );
    expect(html).toContain('<html lang="en">');
    expect(html).toMatch(/lodge a complaint/);
    expect(html).toContain('href="/gizlilik"');
  });
  it('destek sayfası uygulamadaki Yardım sorularının hepsini içerir (ISTEKLER 41)', () => {
    const html = renderLegal(readFileSync('docs/magaza/destek.md', 'utf8'), 'destek.md');
    const help = JSON.parse(readFileSync('packages/i18n/src/help.json', 'utf8'));
    const items = [...help.dealer, ...help.farmer].flatMap((s) => s.items);
    expect(html).not.toContain('{{');
    expect(html.match(/<details>/g)).toHaveLength(items.length);
    for (const i of items) expect(html).toContain(`<summary>${i.q}</summary>`);
  });
  it('doldurulmamış metin yayınlanmaz', () => {
    expect(() => renderLegal('# X\n[DOLDURULACAK: ad]')).toThrow();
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
