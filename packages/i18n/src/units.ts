import type { HelpItem } from './messages';

/** Ekrandaki alan birimi (KARARLAR 107); hangisi olacağına @savran/shared areaUnitFor karar verir. Metinler buradan okur. */
export type AreaUnit = 'decare' | 'hectare' | 'acre';
export type UnitWords = { one: string; many: string };

let current: AreaUnit = 'decare';
export const areaUnit = (): AreaUnit => current;
let pounds = false;
export const usingPounds = (): boolean => pounds;
export function setAreaUnit(unit: AreaUnit, withPounds = false): void {
  current = unit;
  pounds = withPounds;
}

/** Birim kaç dekar; sayılar @savran/shared'da buna göre çevrilir. */
export const decaresPerUnit = (): number => ({ decare: 1, hectare: 10, acre: 4.0468564224 })[current];

/** Dilin birim adlarını verir; dönen işlev o anki birimi okur. */
export function unitWords(words: Record<AreaUnit, UnitWords>): () => UnitWords {
  return () => words[current];
}

/** Yardım sorusu kısaltması: cevap dizi ise adımlar, yazı ise düz cevap. */
export function faq(q: string, answer: string | readonly string[], note?: string): HelpItem {
  return { q, ...(typeof answer === 'string' ? { text: answer } : { steps: answer }), ...(note && { note }) };
}
