import type { HelpItem } from './messages';

/** Alan birimi, bayinin ülkesine göre (KARARLAR 84). Metinler birimi buradan alır; şimdilik her yerde dekar. */
export type AreaUnit = 'decare' | 'hectare' | 'acre';
export type UnitWords = { one: string; many: string; short: string };

let current: AreaUnit = 'decare';
export const areaUnit = (): AreaUnit => current;
export function setAreaUnit(unit: AreaUnit): void {
  current = unit;
}

/** Dilin birim adlarını verir; dönen işlev o anki birimi okur. */
export function unitWords(words: Record<AreaUnit, UnitWords>): () => UnitWords {
  return () => words[current];
}

/** Yardım sorusu kısaltması: cevap dizi ise adımlar, yazı ise düz cevap. */
export function faq(q: string, answer: string | readonly string[], note?: string): HelpItem {
  return { q, ...(typeof answer === 'string' ? { text: answer } : { steps: answer }), ...(note && { note }) };
}
