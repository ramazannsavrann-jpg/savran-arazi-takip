#!/usr/bin/env node
// Rehber sayfaları (KARARLAR 120): docs/rehber/*.md → dist/rehber/<slug>.html ve dist/rehber/index.html.
// Düz HTML, JavaScript yok. "vite build" sonrası çalışır. Fiyat yazılmaz; gübre dozu önerilmez.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { loadLanding } from './build-landing.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const readGuide = (slug) => readFileSync(join(root, 'docs/rehber', `${slug}.md`), 'utf8');
const esc = (t) =>
  t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const STYLE = `
*{box-sizing:border-box}body{margin:0;font:19px/1.6 Inter,system-ui,sans-serif;color:#0b1b2b;background:#fff}
a{color:#1769d2}a:focus-visible{outline:3px solid #45b6e8;outline-offset:3px}
.top{background:#102a43}.top>div{max-width:1120px;margin:0 auto;padding:18px 20px;display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.brand{display:flex;align-items:center;gap:12px;margin-right:auto;color:#fff;font-weight:800;text-decoration:none}
.brand img{padding:5px;border-radius:11px;background:#fff}
.b{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:6px 20px;border-radius:14px;font-weight:800;text-decoration:none;text-align:center}
.w{background:#fff;color:#102a43}.y{background:#f2c12e;color:#0b1b2b}
main{max-width:760px;margin:0 auto;padding:28px 20px 64px}
.crumb{font-size:16px;color:#334e68}
h1{margin:20px 0 24px;font-size:clamp(32px,5.4vw,46px);line-height:1.12;letter-spacing:-1px;font-weight:800;text-wrap:balance}
h1+p{padding:20px 22px;border-radius:18px;background:#eaf2f8}
h2{margin:44px 0 12px;font-size:27px;line-height:1.25;font-weight:800}
li{margin:6px 0}ul,ol{padding-left:26px}
.t{overflow-x:auto;margin:18px 0}table{border-collapse:collapse;width:100%;font-size:17px}
th{background:#102a43;color:#fff}th,td{padding:12px 14px;border:1px solid #cfd8e3;text-align:left;vertical-align:top;min-width:120px}
pre{margin:18px 0;padding:20px 22px;border-radius:18px;background:#eaf2f8;font:18px/1.55 Inter,system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}
code{font:inherit}
.cta{margin:52px 0 0;padding:28px 26px;border-radius:22px;background:#f2c12e}.cta h2{margin:0}.cta p{margin:8px 0 18px}
.cta .b{margin:0 10px 10px 0}.cta .n{background:#102a43;color:#fff}
.list{list-style:none;margin:0;padding:0}.list li{margin:0;padding:20px 0;border-top:1px solid #cfd8e3}
.list a{font-size:22px;line-height:1.3;font-weight:800}.list p{margin:6px 0 0;color:#334e68}
.more{margin-top:48px}
footer{border-top:1px solid #cfd8e3}footer div{max-width:760px;margin:0 auto;padding:20px;display:flex;flex-wrap:wrap;gap:4px 22px;font-size:16px}
footer a{padding:10px 0;color:#334e68}
@media(max-width:560px){.top .brand{width:100%}.top .b{flex:1 1 0}.top .y{flex-grow:1.6}th,td{min-width:0;padding:10px 9px;font-size:16px;line-height:1.4;hyphens:auto;overflow-wrap:break-word}}`;

function page({ title, description, path, body, graph }, m, l) {
  const url = l.site + path;
  const image = `${l.site}/tanitim/paylasim-tr.jpg`;
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll(
    '<',
    '\\u003c',
  );
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Savran Arazi Takip</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/logo.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Savran Arazi Takip">
<meta property="og:locale" content="tr_TR">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json}</script>
<style>${STYLE}</style>
</head>
<body>
<header class="top"><div><a class="brand" href="/"><img src="/logo.png" alt="" width="44" height="44">Savran Arazi Takip</a><a class="b w" href="/#/giris">${esc(m.login)}</a><a class="b y" href="/#/hesap-ac">${esc(m.signUp)}</a></div></header>
<main>
${body}
</main>
<footer><div><a href="/">Ana sayfa</a><a href="/rehber/">Rehber</a><a href="/destek">${esc(m.support)}</a><a href="/gizlilik">${esc(m.privacy)}</a><a href="/kosullar">${esc(m.terms)}</a></div></footer>
</body>
</html>
`;
}

const list = (pages, l) =>
  `<ul class="list">${pages
    .map((p) => `<li><a href="${l.guidePath(p.slug)}">${esc(p.title)}</a><p>${esc(p.description)}</p></li>`)
    .join('')}</ul>`;

const crumbs = (l, items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: l.site + path,
  })),
});
const publisher = (l) => ({
  '@type': 'Organization',
  name: 'Savran Arazi Takip',
  url: `${l.site}/`,
  logo: `${l.site}/logo.png`,
});

export function renderGuide(p, l, md = readGuide(p.slug)) {
  const t = l.landingText('tr');
  const path = l.guidePath(p.slug);
  const html = marked
    .parse(md)
    .replaceAll('<table>', '<div class="t"><table>')
    .replaceAll('</table>', '</table></div>');
  const body = `<nav class="crumb"><a href="/">Ana sayfa</a> › <a href="/rehber/">Rehber</a></nav>
${html}
<section class="cta"><h2>Kendi çiftçinizle deneyin</h2><p>${esc(t.free)}</p><a class="b n" href="/#/hesap-ac">${esc(t.signUp)}</a><a class="b w" href="/">Uygulamayı tanıyın</a></section>
<section class="more"><h2>Öteki rehberler</h2>${list(
    l.GUIDE_PAGES.filter((x) => x.slug !== p.slug),
    l,
  )}</section>`;
  const graph = [
    {
      '@type': 'Article',
      headline: p.title,
      description: p.description,
      inLanguage: 'tr',
      mainEntityOfPage: l.site + path,
      image: `${l.site}/tanitim/paylasim-tr.jpg`,
      author: publisher(l),
      publisher: publisher(l),
    },
    crumbs(l, [
      ['Ana sayfa', '/'],
      ['Rehber', '/rehber/'],
      [p.title, path],
    ]),
  ];
  return page({ ...p, path, body, graph }, t, l);
}

export function renderGuideIndex(l) {
  const title = 'Gübre bayileri ve zirai danışmanlar için rehber';
  const body = `<nav class="crumb"><a href="/">Ana sayfa</a> › Rehber</nav>
<h1>${title}</h1>
<p>Arazide en çok sorulan sorular, kısa ve açık cevaplarıyla.</p>
${list(l.GUIDE_PAGES, l)}`;
  return page(
    {
      title,
      description:
        'Gübreleme planı yazma, aynı tanka konmayan gübreler, çiftçi ve arazi takibi, bayi programı seçimi. Kısa ve açık cevaplar.',
      path: '/rehber/',
      body,
      graph: [
        crumbs(l, [
          ['Ana sayfa', '/'],
          ['Rehber', '/rehber/'],
        ]),
      ],
    },
    l.landingText('tr'),
    l,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const l = await loadLanding();
  const out = join(root, 'apps/web/dist/rehber');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'index.html'), renderGuideIndex(l));
  for (const p of l.GUIDE_PAGES) writeFileSync(join(out, `${p.slug}.html`), renderGuide(p, l));
  console.log(`Rehber hazır: ${l.GUIDE_PAGES.length} sayfa`);
}
