import { readdirSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { FERT_MIX_ITEMS, fertMixCompat } from '../packages/shared/src/fertilizer-mix.ts';
import { readGuide, renderGuide, renderGuideIndex } from './build-guide.mjs';
import { loadLanding, sitemap } from './build-landing.mjs';
import { PAGES } from './build-legal.mjs';
import { findForbidden } from './check-terms.mjs';

let l;
beforeAll(async () => {
  l = await loadLanding();
}, 60000);

describe('rehber', () => {
  it('her yazının sayfası var, listede ve site haritasında', () => {
    const files = readdirSync('docs/rehber').map((f) => f.replace('.md', ''));
    expect(files.sort()).toEqual(l.GUIDE_PAGES.map((p) => p.slug).sort());
    const map = sitemap(l);
    const index = renderGuideIndex(l);
    for (const p of l.GUIDE_PAGES) {
      expect(map).toContain(`<loc>https://arazi.aisaasavran.com/rehber/${p.slug}</loc>`);
      expect(index).toContain(`href="/rehber/${p.slug}"`);
    }
  });

  it('başlık yazıyla aynı, açıklama arama sonucuna sığar, kelime kuralları', () => {
    for (const p of l.GUIDE_PAGES) {
      const md = readGuide(p.slug);
      expect(md.split('\n')[0].replaceAll("'", '’')).toBe(`# ${p.title}`);
      expect(p.description.length, p.slug).toBeLessThanOrEqual(160);
      expect(md, p.slug).toMatch(/^\*\*Kısa cevap:\*\*/m);
      expect(findForbidden([p.slug], () => md)).toEqual([]);
      expect(md).not.toMatch(/ziraat danışman/i);
      expect(renderGuide(p, l)).not.toMatch(/799|4\.399|\bTL\b|₺/);
      expect((renderGuide(p, l).match(/<h1/g) ?? []).length).toBe(1);
    }
  });

  it('site içi bağlantılar var olan sayfalara gider', () => {
    const known = new Set([
      '/',
      '/rehber/',
      '/logo.png',
      '/#/giris',
      '/#/hesap-ac',
      ...l.GUIDE_PAGES.map((p) => l.guidePath(p.slug)),
      ...Object.values(PAGES).map((x) => `/${x}`),
    ]);
    for (const p of l.GUIDE_PAGES)
      for (const [, href] of renderGuide(p, l).matchAll(/href="(\/[^"]*)"/g))
        expect(known.has(href), `${p.slug}: ${href}`).toBe(true);
  });

  it('karışım yazısı uygulamadaki kurallarla aynı', () => {
    const by = (id) => FERT_MIX_ITEMS.find((i) => i.id === id);
    const level = (a, b) => fertMixCompat(by(a), by(b)).level;
    for (const x of ['map', 'mkp', 'dap', 'ure-fosfat', 'npk-18-18-18'])
      expect(level('kalsiyum-nitrat', x), x).toBe('no');
    for (const x of ['potasyum-sulfat', 'magnezyum-sulfat', 'seker-gubre'])
      expect(level('kalsiyum-nitrat', x), x).toBe('no');
    expect(level('demir-sulfat', 'map')).toBe('no');
    expect(level('magnezyum-nitrat', 'map')).toBe('caution');
    for (const x of ['potasyum-nitrat', 'ure', 'amonyum-nitrat', 'magnezyum-nitrat', 'demir-selat'])
      expect(level('kalsiyum-nitrat', x), x).toBe('ok');
  });
});
