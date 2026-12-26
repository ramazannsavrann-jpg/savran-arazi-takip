#!/usr/bin/env node
// Mobil uygulamanın web sürümünü (iPhone testi için — KARARLAR 45) sitenin /uygulama yoluna koyar.
// apps/web "vite build" sonrası çalışır (Cloudflare Pages aynı komutu kullanır):
//   1) apps/mobile → "expo export --platform web" (taban yol /uygulama)
//   2) çıktıyı apps/web/dist/uygulama içine kopyalar
//   3) /uygulama/404.html = uygulamanın index.html'i: Cloudflare Pages bilinmeyen bir adreste en yakın klasördeki
//      404.html'i sunar → /uygulama/dealer/farmers gibi derin bağlantılar ve sayfa yenileme uygulamayı açar.
//      (_redirects ile "/uygulama/* → /uygulama/index.html" kuralı Pages'te döngü sayılıp reddedildi.)
//      Kök dizinde 404.html olmadığı için bayi sitesinin tek sayfa davranışı değişmez.
// Supabase adresi ve publishable anahtar Pages'teki VITE_PUBLIC_* değişkenlerinden alınır (gizli değildir).
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { headTags, loadLanding } from './build-landing.mjs';

export const BASE = '/uygulama';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = join(root, 'apps/mobile');
const dist = join(root, 'apps/web/dist');

/** Uygulamanın alt yolları için Pages'in sunacağı yedek sayfa (klasör içi 404.html). */
export const FALLBACK = '404.html';

/**
 * Expo'nun hazır sayfası kendini İngilizce tanıtır (lang="en"); Chrome da Türkçe ekranı "çevirip" bozar
 * ("kg" → "kilogram", "Araziyi düzenle" → "Araziyi"). Sayfa Türkçe işaretlenir, tarayıcı çevirisi kapatılır.
 */
export function markTurkish(html) {
  const out = html
    .replace(/<html lang="[^"]*">/, '<html lang="tr" translate="no" class="notranslate">')
    .replace('<head>', '<head>\n    <meta name="google" content="notranslate" />');
  if (!out.includes('<html lang="tr" translate="no"') || !out.includes('content="notranslate"'))
    throw new Error('Sayfa dili Türkçe yapılamadı: Expo index.html biçimi değişmiş');
  return out;
}

/**
 * /uygulama paylaşılınca (WhatsApp, Instagram) resimli kart çıksın. Asıl sayfa tanıtım sayfasıdır (canonical "/"):
 * arama motoru yazısı olmayan uygulama kabuğunu değil onu gösterir.
 */
export function addShareCard(html, tags) {
  const out = html.replace(/<title>[^<]*<\/title>\s*/, '').replace('</head>', () => `${tags}\n  </head>`);
  if (!out.includes('og:image'))
    throw new Error('Paylaşım kartı eklenemedi: Expo index.html biçimi değişmiş');
  return out;
}

async function main() {
  if (!existsSync(dist)) throw new Error('Önce web derlemesi (vite build) çalışmalı: apps/web/dist yok');
  const env = {
    ...process.env,
    EXPO_WEB_BASE_URL: BASE,
    EXPO_PUBLIC_SUPABASE_URL:
      process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.VITE_PUBLIC_SUPABASE_URL || '',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      '',
  };
  const out = mkdtempSync(join(tmpdir(), 'savran-app-web-'));
  try {
    execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], {
      cwd: mobile,
      env,
      stdio: 'inherit',
    });
    const target = join(dist, BASE.slice(1));
    rmSync(target, { recursive: true, force: true });
    cpSync(out, target, { recursive: true });
    const index = join(target, 'index.html');
    writeFileSync(
      index,
      addShareCard(markTurkish(readFileSync(index, 'utf8')), headTags('tr', await loadLanding())),
    );
    copyFileSync(index, join(target, FALLBACK));
    if (existsSync(join(dist, FALLBACK)))
      throw new Error('Kökte 404.html olmamalı (bayi sitesi tek sayfa çalışır)');
    console.log(`Uygulamanın web sürümü hazır: dist${BASE}`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
