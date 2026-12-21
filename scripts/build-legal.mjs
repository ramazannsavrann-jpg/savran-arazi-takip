#!/usr/bin/env node
// Gizlilik politikası, KVKK metni ve kullanım koşullarını docs/magaza/*.md'den düz HTML sayfaya çevirir:
// dist/gizlilik.html → arazi.aisaasavran.com/gizlilik (Cloudflare Pages uzantısız sunar). JavaScript gerekmez;
// mağaza denetçileri ve arama motorları doğrudan okur. Metin tek yerde (docs) değişir.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PAGES = {
  'gizlilik-politikasi.md': 'gizlilik',
  'kvkk-aydinlatma-metni.md': 'kvkk',
  'kullanim-kosullari.md': 'kosullar',
  'privacy-policy-en.md': 'privacy',
  'destek.md': 'destek',
};
// İngilizce sayfalar (AB/İngiltere kullanıcıları için GDPR sürümü, KARARLAR 84).
const EN = new Set(['privacy-policy-en.md']);
const LINKS = { ...PAGES, 'hesap-silme.md': 'hesap-sil' };

const esc = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Uygulamadaki Yardım soruları (packages/i18n/src/help.json) → /destek sayfasında dokununca açılan sorular. */
export function renderHelp(help) {
  const item = ({ q, text, steps, note }) =>
    `<details><summary>${esc(q)}</summary>` +
    (text ? `<p>${esc(text)}</p>` : '') +
    (steps ? `<ol>${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '') +
    (note ? `<p class="n">${esc(note)}</p>` : '') +
    '</details>';
  const role = (title, sections) =>
    `<h2>${title}</h2>` +
    sections.map((s) => `<h3>${esc(s.title)}</h3>${s.items.map(item).join('')}`).join('');
  return role('Bayiler/zirai danışmanlar için', help.dealer) + role('Çiftçiler için', help.farmer);
}

export function renderLegal(md, file = '') {
  const en = EN.has(file);
  // Doldurulmamış ya da taslak metin yayına çıkmasın.
  if (/DOLDURULACAK|Taslak/.test(md)) throw new Error('Metinde doldurulmamış/taslak bölüm var');
  const linked = md.replace(/\]\(([\w-]+\.md)\)/g, (_, f) => {
    if (!LINKS[f]) throw new Error(`Yayınlanmayan sayfaya bağlantı: ${f}`);
    return `](/${LINKS[f]})`;
  });
  const title = /^# (.+)$/m.exec(md)?.[1] ?? 'Savran Arazi Takip';
  const help = () => JSON.parse(readFileSync(join(root, 'packages/i18n/src/help.json'), 'utf8'));
  const body = marked
    .parse(linked)
    .replace('<p>{{YARDIM}}</p>', () => renderHelp(help()))
    .replaceAll('<table>', '<div class="t"><table>')
    .replaceAll('</table>', '</table></div>');
  return `<!doctype html>
<html lang="${en ? 'en' : 'tr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.includes('Savran') ? title : `${title} — Savran Arazi Takip`}</title>
<link rel="icon" href="/logo.png">
<style>
body{margin:0;font:18px/1.6 Inter,system-ui,sans-serif;color:#16202c;background:#f4f6f9}
main{max-width:780px;margin:0 auto;padding:24px 20px 64px}
h1{font-size:30px;line-height:1.25}h2{font-size:22px;margin-top:36px}
a{color:#1769d2}.t{overflow-x:auto}table{border-collapse:collapse;font-size:16px;background:#fff}
th,td{border:1px solid #cfd8e3;padding:8px 10px;text-align:left;vertical-align:top;min-width:110px}
details{background:#fff;border:1px solid #cfd8e3;border-radius:14px;margin:10px 0;padding:0 16px}
summary{cursor:pointer;font-weight:700;padding:14px 0}.n{background:#e8f1fd;border-radius:10px;padding:10px 12px}
nav{display:flex;flex-wrap:wrap;gap:8px 18px;border-top:1px solid #cfd8e3;margin-top:40px;padding-top:16px}
</style>
</head>
<body><main>
<p><a href="/">← Savran Arazi Takip</a></p>
${body}
${
  en
    ? '<nav><a href="/privacy">Privacy policy</a><a href="/gizlilik">Gizlilik politikası (Türkçe)</a><a href="/kosullar">Terms of use (Turkish)</a><a href="/hesap-sil">Delete my account</a></nav>'
    : '<nav><a href="/gizlilik">Gizlilik politikası</a><a href="/kvkk">KVKK aydınlatma metni</a><a href="/kosullar">Kullanım koşulları</a><a href="/privacy">Privacy policy (English)</a><a href="/hesap-sil">Hesabımı sil</a><a href="/destek">Yardım ve destek</a></nav>'
}
</main></body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [file, out] of Object.entries(PAGES)) {
    writeFileSync(
      join(root, 'apps/web/dist', `${out}.html`),
      renderLegal(readFileSync(join(root, 'docs/magaza', file), 'utf8'), file),
    );
  }
  console.log(`Bilgi sayfaları hazır: ${Object.values(PAGES).join(', ')}`);
}
