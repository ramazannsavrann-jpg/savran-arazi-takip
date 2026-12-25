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

describe('Kullanım videosu (KARARLAR 116)', () => {
  const videos = (l: Lang, role: 'dealer' | 'farmer') => {
    setLang(l);
    const out = tr.help[role].flatMap((s) => s.items.flatMap((i) => i.video ?? []));
    setLang('tr');
    return out;
  };
  it('video yalnız Türkçe sorularda; saniyeler videonun içinde', () => {
    for (const [role, sure, enAz] of [
      ['dealer', 542, 30],
      ['farmer', 320, 15],
    ] as const) {
      expect(videos('tr', role).length).toBeGreaterThan(enAz);
      for (const v of videos('tr', role)) expect(Number.isInteger(v) && v > 0 && v < sure).toBe(true);
      for (const l of LANGS.filter((x) => x !== 'tr')) expect(videos(l, role)).toEqual([]);
    }
  });
  it('arama sorusunda hastalık/zararlı yazın denmez (Ramazan, 2026-12-25)', () => {
    const q = tr.help.dealer.flatMap((s) => s.items).find((i) => i.q === 'İlacı nasıl ararım?');
    expect(JSON.stringify(q)).not.toMatch(/hastalık|zararlı/i);
  });
});
