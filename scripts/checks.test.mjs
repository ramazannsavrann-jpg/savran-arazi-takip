import { describe, expect, it } from 'vitest';
import { scan } from './check-secrets.mjs';
import { findForbidden } from './check-terms.mjs';
import { withAppRedirect } from './build-app-web.mjs';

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
  it('/uygulama yönlendirmesini başa bir kez ekler, diğer kuralları korur', () => {
    const rule = '/uygulama/* /uygulama/index.html 200';
    expect(withAppRedirect('')).toBe(`${rule}\n`);
    expect(withAppRedirect('/eski /yeni 301\n')).toBe(`${rule}\n/eski /yeni 301\n`);
    expect(withAppRedirect(withAppRedirect('/eski /yeni 301'))).toBe(`${rule}\n/eski /yeni 301\n`);
  });
});
