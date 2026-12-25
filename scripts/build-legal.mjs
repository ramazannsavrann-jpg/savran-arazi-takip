#!/usr/bin/env node
// Gizlilik politikası, KVKK metni ve kullanım koşullarını docs/magaza/*.md'den düz HTML sayfaya çevirir:
// dist/gizlilik.html → arazi.aisaasavran.com/gizlilik (Cloudflare Pages uzantısız sunar). Öteki diller docs/magaza/<dil>/ klasöründe:
// İngilizce /privacy, /terms, /support; diğerleri /es/privacy gibi. JavaScript gerekmez;
// mağaza denetçileri ve arama motorları doğrudan okur. Metin tek yerde (docs) değişir.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const LEGAL_LANGS = ['tr', 'en', 'es', 'de', 'fr', 'pt', 'it'];
const KINDS = ['privacy', 'terms', 'support'];
const TR = { privacy: 'gizlilik', terms: 'kosullar', support: 'destek' };
const pathOf = (l, kind) => (l === 'tr' ? TR[kind] : l === 'en' ? kind : `${l}/${kind}`);

/** docs/magaza'daki dosya → sitedeki yol. */
export const PAGES = {
  'gizlilik-politikasi.md': 'gizlilik',
  'kvkk-aydinlatma-metni.md': 'kvkk',
  'kullanim-kosullari.md': 'kosullar',
  'destek.md': 'destek',
  ...Object.fromEntries(
    LEGAL_LANGS.slice(1).flatMap((l) => KINDS.map((k) => [`${l}/${k}.md`, pathOf(l, k)])),
  ),
};
const LINKS = { ...PAGES, 'hesap-silme.md': 'hesap-sil' };

const esc = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Uygulamanın o dildeki metinleri (packages/i18n): sayfa altı bağlantı adları ve Yardım soruları. */
export async function loadTexts() {
  const { runnerImport } = await import('vite');
  const { module: m } = await runnerImport(join(root, 'packages/i18n/src/index.ts'));
  const { module: shared } = await runnerImport(join(root, 'packages/shared/src/help-video.ts'));
  const out = {};
  for (const l of LEGAL_LANGS) {
    m.setLang(l);
    out[l] = { ...m.tr, langName: m.langName(l), helpVideoUrl: shared.helpVideoUrl };
  }
  return out;
}

/** Uygulamadaki Yardım soruları → destek sayfasında dokununca açılan sorular. */
export function renderHelp(t) {
  const { helpVideoUrl } = t;
  const link = (second, label) =>
    `<p><a class="v" href="${helpVideoUrl(second)}" target="_blank" rel="noopener">${esc(label)}</a></p>`;
  const item = ({ q, text, steps, note, video }) =>
    `<details><summary>${esc(q)}</summary>` +
    (text ? `<p>${esc(text)}</p>` : '') +
    (steps ? `<ol>${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '') +
    (note ? `<p class="n">${esc(note)}</p>` : '') +
    (video !== undefined ? link(video, `▶ ${t.help.videoWatch}`) : '') +
    '</details>';
  const role = (title, sections) =>
    `<h2>${esc(title)}</h2>` +
    sections.map((s) => `<h3>${esc(s.title)}</h3>${s.items.map(item).join('')}`).join('');
  // Kullanım videosu Türkçe: yalnız sorularında video olan dilin sayfasında (KARARLAR 116).
  const video = t.help.dealer.some((s) => s.items.some((i) => i.video !== undefined));
  return (
    (video ? link(0, `▶ ${t.help.videoTitle}`) : '') +
    role(t.roleSelect.dealer, t.help.dealer) +
    role(t.roleSelect.farmer, t.help.farmer)
  );
}

export function renderLegal(md, file, texts) {
  const lang = file.includes('/') ? file.split('/')[0] : 'tr';
  const t = texts[lang];
  // Doldurulmamış ya da taslak metin yayına çıkmasın.
  if (/DOLDURULACAK|Taslak/.test(md)) throw new Error('Metinde doldurulmamış/taslak bölüm var');
  const linked = md.replace(/\]\(([\w./-]+\.md)\)/g, (_, f) => {
    const target = LINKS[posix.join(posix.dirname(file), f)];
    if (!target) throw new Error(`Yayınlanmayan sayfaya bağlantı: ${f}`);
    return `](/${target})`;
  });
  const title = /^# (.+)$/m.exec(md)?.[1] ?? t.appName;
  const body = marked
    .parse(linked)
    .replace('<p>{{YARDIM}}</p>', () => renderHelp(t))
    .replaceAll('<table>', '<div class="t"><table>')
    .replaceAll('</table>', '</table></div>');
  const link = (href, text) => `<a href="/${href}">${esc(text)}</a>`;
  const kind = lang === 'tr' ? KINDS.find((k) => TR[k] === PAGES[file]) : /(\w+)\.md$/.exec(file)[1];
  const nav = [
    link(pathOf(lang, 'privacy'), t.legal.privacy),
    ...(lang === 'tr' ? [link('kvkk', t.legal.kvkk)] : []),
    link(pathOf(lang, 'terms'), t.legal.terms),
    link(pathOf(lang, 'support'), t.legal.support),
    link('hesap-sil', t.deleteAccount.title),
  ];
  const langs = LEGAL_LANGS.filter((l) => l !== lang).map(
    (l) => `<a href="/${pathOf(l, kind ?? 'privacy')}" lang="${l}">${texts[l].langName}</a>`,
  );
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.includes('Savran') ? title : `${title} — ${t.appName}`}</title>
<link rel="icon" href="/logo.png">
<style>
body{margin:0;font:18px/1.6 Inter,system-ui,sans-serif;color:#16202c;background:#f4f6f9}
main{max-width:780px;margin:0 auto;padding:24px 20px 64px}
h1{font-size:30px;line-height:1.25}h2{font-size:22px;margin-top:36px}
a{color:#1769d2}.t{overflow-x:auto}table{border-collapse:collapse;font-size:16px;background:#fff}
th,td{border:1px solid #cfd8e3;padding:8px 10px;text-align:left;vertical-align:top;min-width:110px}
details{background:#fff;border:1px solid #cfd8e3;border-radius:14px;margin:10px 0;padding:0 16px}
summary{cursor:pointer;font-weight:700;padding:14px 0}a.v{display:inline-block;background:#e8f1fd;border-radius:10px;padding:10px 14px;font-weight:700;text-decoration:none}.n{background:#e8f1fd;border-radius:10px;padding:10px 12px}
nav{display:flex;flex-wrap:wrap;gap:8px 18px;border-top:1px solid #cfd8e3;margin-top:40px;padding-top:16px}
nav.l{margin-top:16px}
</style>
</head>
<body><main>
<p><a href="/">← ${t.appName}</a></p>
${body}
<nav>${nav.join('')}</nav>
<nav class="l">${langs.join('')}</nav>
</main></body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const texts = await loadTexts();
  for (const [file, out] of Object.entries(PAGES)) {
    const target = join(root, 'apps/web/dist', `${out}.html`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, renderLegal(readFileSync(join(root, 'docs/magaza', file), 'utf8'), file, texts));
  }
  console.log(`Bilgi sayfaları hazır: ${Object.values(PAGES).join(', ')}`);
}
