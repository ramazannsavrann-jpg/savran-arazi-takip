#!/usr/bin/env node
// Ürün kuralı: kullanıcıya görünen hiçbir yerde "reçete" kelimesi geçmez → "Gübreleme Planlaması".
// apps/ ve packages/ altındaki kaynak dosyaları tarar (docs/ hariç: kural metni orada yazıyor).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const FORBIDDEN = /re[çc]ete|recete/i;

export function findForbidden(files, read = (f) => readFileSync(f, 'utf8')) {
  const hits = [];
  for (const file of files) {
    const lines = read(file).split('\n');
    lines.forEach((line, i) => {
      if (FORBIDDEN.test(line) && !line.includes('terim-kontrolü:izin'))
        hits.push(`${file}:${i + 1}: ${line.trim()}`);
    });
  }
  return hits;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = execFileSync(
    'git',
    ['ls-files', '-co', '--exclude-standard', 'apps', 'packages', 'supabase'],
    {
      encoding: 'utf8',
    },
  )
    .split('\n')
    .filter((f) => /\.(tsx?|jsx?|json|html|sql|md)$/.test(f));
  const hits = findForbidden(files);
  if (hits.length) {
    console.error('"reçete" kelimesi bulundu (yerine "Gübreleme Planlaması"):\n' + hits.join('\n'));
    process.exit(1);
  }
  console.log(`Terim kontrolü temiz (${files.length} dosya).`);
}
