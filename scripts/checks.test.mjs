import { describe, expect, it } from 'vitest';
import { scan } from './check-secrets.mjs';
import { findForbidden } from './check-terms.mjs';
import { addShareCard, BASE, FALLBACK, markTurkish } from './build-app-web.mjs';

const reader = (map) => (f) => map[f];

describe('check-secrets', () => {
  it('secret anahtarı yakalar', () => {
    const r = scan(['a.ts'], reader({ 'a.ts': `const k = "sb_secret_${'x'.repeat(20)}"` }));
    expect(r).toHaveLength(1);
  });
  it('.env dosyasını yakalar, .env.example serbest', () => {
    expect(scan(['apps/mobile/.env'], reader({}))).toHaveLength(1);
    expect(
      scan(['apps/mobile/.env.example'], reader({ 'apps/mobile/.env.example': 'X=sb_publishable_...' })),
    ).toHaveLength(0);
  });
  it('publishable anahtar serbest', () => {
    expect(scan(['a.ts'], reader({ 'a.ts': 'sb_publishable_abcdefghijklmnop' }))).toHaveLength(0);
  });
});

describe('check-terms', () => {
  it('reçete kelimesini yakalar', () => {
    expect(findForbidden(['a.ts'], reader({ 'a.ts': "const t = 'Reçete'" }))).toHaveLength(1);
    expect(findForbidden(['a.ts'], reader({ 'a.ts': "const t = 'recete'" }))).toHaveLength(1);
  });
  it('Gübreleme Planlaması serbest', () => {
    expect(findForbidden(['a.ts'], reader({ 'a.ts': "const t = 'Gübreleme Planlaması'" }))).toHaveLength(0);
  });
});

describe('build-app-web', () => {
  it('uygulama /uygulama altında, yedek sayfa klasör içi 404.html', () => {
    expect(BASE).toBe('/uygulama');
    expect(FALLBACK).toBe('404.html');
  });
  it('sayfa Türkçe işaretlenir, tarayıcı çevirisi kapalı', () => {
    const html = markTurkish('<!doctype html>\n<html lang="en">\n  <head>\n  </head></html>');
    expect(html).toContain('<html lang="tr" translate="no" class="notranslate">');
    expect(html).toContain('<meta name="google" content="notranslate" />');
    expect(html).not.toContain('lang="en"');
    expect(() => markTurkish('<html><body></body></html>')).toThrow();
  });
  it('paylaşım kartı eklenir, Expo başlığı kalkar', () => {
    const html = addShareCard(
      '<head><title>Savran Field</title></head>',
      '<meta property="og:image" content="x">',
    );
    expect(html).not.toContain('Savran Field');
    expect(html).toContain('og:image');
    expect(() => addShareCard('<body></body>', '')).toThrow();
  });
});
