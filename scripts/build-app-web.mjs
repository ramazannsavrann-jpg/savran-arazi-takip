#!/usr/bin/env node
// Mobil uygulamanın web sürümünü (iPhone testi için — KARARLAR 45) sitenin /uygulama yoluna koyar.
// apps/web "vite build" sonrası çalışır (Cloudflare Pages aynı komutu kullanır):
//   1) apps/mobile → "expo export --platform web" (taban yol /uygulama)
//   2) çıktıyı apps/web/dist/uygulama içine kopyalar
//   3) _redirects: /uygulama/* → /uygulama/index.html (tek sayfa uygulama; diğer yollar bayi sitesinde kalır)
// Supabase adresi ve publishable anahtar Pages'teki VITE_PUBLIC_* değişkenlerinden alınır (gizli değildir).
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BASE = '/uygulama';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = join(root, 'apps/mobile');
const dist = join(root, 'apps/web/dist');

/** Pages _redirects içeriğine /uygulama kuralını (bir kez) ekler. */
export function withAppRedirect(existing) {
  const rule = `${BASE}/* ${BASE}/index.html 200`;
  const lines = existing.split('\n').filter((l) => l.trim() && l.trim() !== rule);
  return [rule, ...lines].join('\n') + '\n';
}

function main() {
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
    const redirects = join(dist, '_redirects');
    writeFileSync(redirects, withAppRedirect(existsSync(redirects) ? readFileSync(redirects, 'utf8') : ''));
    console.log(`Uygulamanın web sürümü hazır: dist${BASE}`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
