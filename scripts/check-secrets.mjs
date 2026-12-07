#!/usr/bin/env node
// Repo herkese açık: git'e eklenen dosyalarda gizli anahtar varsa hata verir.
// Kullanım: node scripts/check-secrets.mjs  (git ls-files ile izlenen dosyaları tarar)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const PATTERNS = [
  { name: 'Supabase secret anahtarı', re: /sb_secret_[A-Za-z0-9_-]{10,}/ },
  {
    name: 'service_role JWT',
    re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]*?(c2VydmljZV9yb2xl|InNlcnZpY2Vfcm9sZS)[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+/,
  },
  { name: 'Özel anahtar (PEM)', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Google API anahtarı', re: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'GitHub token', re: /gh[pousr]_[A-Za-z0-9]{36,}/ },
  { name: 'Expo erişim tokenı', re: /EXPO_TOKEN\s*=\s*\S{20,}/ },
  {
    name: 'Veritabanı şifreli bağlantı',
    re: /postgres(?:ql)?:\/\/[^:\s]+:(?!postgres@)[^@\s]{6,}@(?!127\.0\.0\.1|localhost)/,
  },
];

const FORBIDDEN_FILES = [
  /(^|\/)\.env$/,
  /(^|\/)\.env\.(?!example$)[^/]+$/,
  /\.(pem|p8|p12|jks|keystore)$/,
  /service-account.*\.json$/,
];

export function scan(files, read = (f) => readFileSync(f, 'utf8')) {
  const problems = [];
  for (const file of files) {
    if (FORBIDDEN_FILES.some((re) => re.test(file))) {
      problems.push(`${file}: bu dosya repo'ya eklenmemeli`);
      continue;
    }
    if (/\.(png|jpe?g|gif|ico|ttf|otf|woff2?)$/i.test(file)) continue;
    let text;
    try {
      text = read(file);
    } catch {
      continue;
    }
    for (const { name, re } of PATTERNS) {
      if (re.test(text)) problems.push(`${file}: ${name}`);
    }
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
    .filter((f) => !f.startsWith('scripts/check-secrets'));
  const problems = scan(files);
  if (problems.length) {
    console.error('Gizli bilgi bulundu:\n' + problems.map((p) => ' - ' + p).join('\n'));
    process.exit(1);
  }
  console.log(`Gizli bilgi taraması temiz (${files.length} dosya).`);
}
