#!/usr/bin/env node
// Tanıtım sayfasını her dil için düz HTML'e yazar (KARARLAR 119): dist/index.html (Türkçe), dist/en/index.html …
// "vite build" sonrası çalışır. Yazılar HTML'in içinde olduğundan Google ve yapay zekâ botları JavaScript
// çalıştırmadan okur; başlık, paylaşım kartı, dil bağlantıları ve yapılandırılmış bilgi (schema.org) de burada eklenir.
// Ayrıca sitemap.xml üretir. Fiyat hiçbir yere yazılmaz (Ramazan, 2026-12-26).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { PAGES } from './build-legal.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'apps/web/dist');
const HEAD_MARK = /<!--tanitim-ust:[^>]*-->/;
const OG_LOCALE = {
  tr: 'tr_TR',
  en: 'en_US',
  es: 'es_ES',
  de: 'de_DE',
  fr: 'fr_FR',
  pt: 'pt_BR',
  it: 'it_IT',
};

const esc = (t) =>
  t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** Sayfa, metinler ve ortak adresler (TypeScript kaynaktan). */
export async function loadLanding() {
  const { runnerImport } = await import('vite');
  const load = async (f) => (await runnerImport(join(root, f), { configFile: false })).module;
  const texts = await load('apps/web/src/landing-text.ts');
  const links = await load('packages/shared/src/link.ts');
  const { Landing } = await load('apps/web/src/Landing.tsx');
  const guide = await load('apps/web/src/guide-pages.ts');
  return { ...texts, ...guide, Landing, site: links.SITE_URL, appStore: links.APP_STORE_URL };
}

/** Hazır HTML yalnız tanıtım gösterilecekse görünsün: oturumu olan kişi paneli beklerken tanıtım yanıp sönmesin.
 *  Koşul apps/web/src/landing-route.ts (startsWithLanding) ile aynıdır. */
export const HIDE_SCRIPT = `(function(){try{var p=location.pathname.replace(/^\\/+|\\/+$/g,'');if((p&&!/^(en|es|de|fr|pt|it)$/.test(p))||location.hash.length>2||/[?&](code|error)=/.test(location.search)||Object.keys(localStorage).some(function(k){return /^sb-.+-auth-token$/.test(k)}))document.documentElement.classList.add('panel')}catch(e){}})()`;

export function headTags(l, m) {
  const t = m.landingText(l);
  const url = m.site + m.landingPath(l);
  const image = `${m.site}/tanitim/paylasim-${l}.jpg`;
  const langs = Object.keys(m.landing);
  return [
    `<title>${esc(t.metaTitle)}</title>`,
    `<meta name="description" content="${esc(t.metaDescription)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...langs.map((x) => `<link rel="alternate" hreflang="${x}" href="${m.site}${m.landingPath(x)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${m.site}${m.landingPath('en')}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(t.appName)}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[l]}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(t.appName)}: ${esc(t.title)}" />`,
    `<meta property="og:description" content="${esc(t.metaDescription)}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n    ');
}

/** schema.org: uygulamanın kimliği ve sayfadaki soru-cevaplar (sayfada yazanın aynısı). */
export function structuredData(l, m) {
  const t = m.landingText(l);
  const url = m.site + m.landingPath(l);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MobileApplication',
        '@id': `${m.site}/#app`,
        name: t.appName,
        alternateName: l === 'tr' ? m.landing.en.appName : m.landing.tr.appName,
        description: t.metaDescription,
        url,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'iOS, Android',
        installUrl: m.appStore,
        sameAs: [m.appStore],
        image: `${m.site}/logo.png`,
        screenshot: [1, 2, 4, 3, 6].map((n) => `${m.site}/tanitim/${l}-${n}.webp`),
        inLanguage: Object.keys(m.landing),
        audience: { '@type': 'Audience', audienceType: t.audience.replace(/\.$/, '') },
        author: { '@type': 'Person', name: 'Ramazan Savran' },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#sorular`,
        inLanguage: l,
        mainEntity: t.faq.map(([name, text]) => ({
          '@type': 'Question',
          name,
          acceptedAnswer: { '@type': 'Answer', text },
        })),
      },
    ],
  };
}

export function renderPage(shell, l, m) {
  if (!HEAD_MARK.test(shell) || !shell.includes('<div id="root"></div>'))
    throw new Error('index.html biçimi değişmiş: tanıtım yazılamadı');
  const json = JSON.stringify(structuredData(l, m)).replaceAll('<', '\\u003c');
  const head = [
    headTags(l, m),
    `<script type="application/ld+json">${json}</script>`,
    `<style>.panel #root{visibility:hidden}</style>`,
    `<script>${HIDE_SCRIPT}</script>`,
  ].join('\n    ');
  const body = renderToString(createElement(m.Landing, { l }));
  return shell
    .replace(/<html lang="[^"]*">/, `<html lang="${l}">`)
    .replace(/\s*<title>[^<]*<\/title>/, '')
    .replace(HEAD_MARK, () => head)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

/** Tanıtım sayfaları (dil eşleriyle), rehber ve bilgi sayfaları. */
export function sitemap(m) {
  const langs = Object.keys(m.landing);
  const alternates = [...langs, 'x-default']
    .map(
      (x) =>
        `<xhtml:link rel="alternate" hreflang="${x}" href="${m.site}${m.landingPath(x === 'x-default' ? 'en' : x)}"/>`,
    )
    .join('');
  const urls = [
    ...langs.map((l) => `<url><loc>${m.site}${m.landingPath(l)}</loc>${alternates}</url>`),
    `<url><loc>${m.site}${m.guidePath()}</loc></url>`,
    ...m.GUIDE_PAGES.map((p) => `<url><loc>${m.site}${m.guidePath(p.slug)}</loc></url>`),
    ...Object.values(PAGES).map((p) => `<url><loc>${m.site}/${p}</loc></url>`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = await loadLanding();
  const shell = readFileSync(join(dist, 'index.html'), 'utf8');
  for (const l of Object.keys(m.landing)) {
    if (!process.env.TASLAK && !existsSync(join(dist, `tanitim/paylasim-${l}.jpg`)))
      throw new Error(`Paylaşım resmi yok: ${l}`);
    const target = join(dist, m.landingPath(l), 'index.html');
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, renderPage(shell, l, m));
  }
  writeFileSync(join(dist, 'sitemap.xml'), sitemap(m));
  console.log(`Tanıtım sayfaları hazır: ${Object.keys(m.landing).map(m.landingPath).join(' ')}`);
}
