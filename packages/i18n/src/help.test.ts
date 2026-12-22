import { describe, expect, it } from 'vitest';
import { LANGS, setLang, tr, type Lang } from './index';

/** Uygulamadaki bütün yazılar (yardım hariç); fonksiyonlar örnek değerle çağrılır. */
function texts(o: unknown, out: string[] = []): string[] {
  if (typeof o === 'string') out.push(o);
  else if (typeof o === 'function') texts((o as (...a: unknown[]) => unknown)('1', '1', '1'), out);
  else if (o && typeof o === 'object') Object.values(o).forEach((v) => texts(v, out));
  return out;
}

describe.each(LANGS)('Yardım soruları (ISTEKLER 41) — %s', (l: Lang) => {
  setLang(l);
  const { help, ...rest } = tr;
  setLang('tr');
  const app = texts(rest).join('\n');
  for (const role of ['dealer', 'farmer'] as const) {
    const items = help[role].flatMap((s) => s.items);
    it(`${role}: her sorunun cevabı var, soru iki kez yazılmamış`, () => {
      expect(new Set(items.map((i) => i.q)).size).toBe(items.length);
      for (const i of items) expect(!!i.text !== !!i.steps?.length, i.q).toBe(true);
    });
    it(`${role}: cevaplarda tırnak içindeki düğme adları uygulamada aynen var`, () => {
      for (const i of items) {
        const answer = [i.text, i.note, ...(i.steps ?? [])].filter(Boolean).join('\n');
        for (const [, name] of answer.matchAll(/"([^"]+)"/g)) {
          if (name!.startsWith('Son ilaçlama ile hasat arası')) continue; // örnek kart yazısı
          expect(app, `${i.q} → "${name}"`).toContain(name);
        }
      }
    });
  }
  it('yalnız "bayi" yazılmaz: "bayi/zirai danışman" (ISTEKLER 39)', () => {
    const all = texts(help).join('\n');
    expect(all).not.toMatch(/ziraat danışman/i);
  });
});
