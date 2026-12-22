import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('dosya düzeyinde metin saklanmaz (dil değişince eski dilde kalır)', () => {
  const bad = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name) && !/Admin\.tsx$|\.test\./.test(e.name))
        for (const m of readFileSync(p, 'utf8').matchAll(/^(?:export )?const [\s\S]*?^(?=\S)/gm))
          if (
            /^[^\n]*= *tr\./.test(m[0]) ||
            (/=\s*[[{]\n/.test(m[0]) && !/=>|function/.test(m[0]) && /\btr\./.test(m[0]))
          )
            bad.push(`${p}: ${m[0].split('\n')[0]}`);
    }
  };
  walk('apps/mobile/src');
  walk('apps/web/src');
  expect(bad).toEqual([]);
});
