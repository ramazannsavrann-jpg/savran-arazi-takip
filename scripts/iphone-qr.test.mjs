import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { linkCodeUrl } from '../packages/shared/src/link.ts';

// iPhone'da QR'ın uygulamayı doğrudan açması (KARARLAR 110): site dosyası, uygulama ayarı ve QR adresi birbirini tutmalı.
it('QR adresi, uygulama ayarı ve site dosyası uyumlu', () => {
  const site = JSON.parse(readFileSync('apps/web/public/.well-known/apple-app-site-association', 'utf8'));
  const { ios } = JSON.parse(readFileSync('apps/mobile/app.json', 'utf8')).expo;
  const url = new URL(linkCodeUrl('4829'));
  expect(ios.associatedDomains).toEqual([`applinks:${url.host}`]);
  const [app] = site.applinks.details;
  expect(app.appIDs).toEqual([`6V4TJ97D8Q.${ios.bundleIdentifier}`]);
  expect(app.components.filter((c) => !c.exclude).map((c) => c['/'])).toEqual([url.pathname]);
  expect(readFileSync('apps/web/public/_headers', 'utf8')).toContain(
    '/.well-known/apple-app-site-association',
  );
});
