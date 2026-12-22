import { formats } from './locale';

/**
 * Sayı ve miktar biçimlendirme; ayırıcılar ekrandaki dilden (locale.ts), varsayılan Türkçe.
 * Kural: yalnızca dekara verilecek miktar gösterilir; toplam miktar hesaplanmaz.
 * Hermes'in Intl desteği cihaza göre değiştiği için biçimlendirme elle yapılır.
 */

/** Dekar başına miktar birimleri: kg, L ve g (KARARLAR 36; gram ISTEKLER 29 ile geri geldi). Yeni kalemde varsayılan kg. */
export const AMOUNT_UNITS = ['kg', 'g', 'L'] as const;
export const DEFAULT_UNIT: AmountUnit = 'kg';
export type AmountUnit = (typeof AMOUNT_UNITS)[number];

/** Ekranda ve WhatsApp metninde görünen birim adı (KARARLAR 98); veritabanında kg / g / L kalır. */
export const unitLabel = (unit: AmountUnit): string => ({ kg: 'KG', g: formats().gram, L: 'L' })[unit];

export function isAmountUnit(value: string): value is AmountUnit {
  return (AMOUNT_UNITS as readonly string[]).includes(value);
}

/**
 * Sayıyı Türkçe biçimde yazar: ondalık virgül, binlik nokta, en fazla `maxDecimals` hane,
 * sondaki sıfırlar atılır. Örnek: 2.5 → "2,5", 37.50 → "37,5", 1250 → "1.250".
 */
export function formatNumberTr(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) {
    throw new RangeError('Geçersiz sayı');
  }
  const factor = 10 ** maxDecimals;
  // (1 + EPSILON): 1.005 * 100 = 100.49999… gibi kayan nokta hatalarını düzeltir.
  const rounded = Math.round(Math.abs(value) * factor * (1 + Number.EPSILON)) / factor;
  const [intPart = '0', decPart = ''] = rounded.toFixed(maxDecimals).split('.');
  const intWithDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, formats().group);
  const trimmedDec = decPart.replace(/0+$/, '');
  const sign = value < 0 && rounded !== 0 ? '-' : '';
  return sign + intWithDots + (trimmedDec ? formats().decimal + trimmedDec : '');
}

/** Ekranda büyük gösterilen kısım ve altındaki "/dekar" ayrı ayrı. */
export interface AmountParts {
  /** Örn. "2,5 KG" */
  main: string;
  /** "/dekar" (dile ve birime göre) */
  suffix: string;
}

function assertAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new RangeError('Miktar sıfırdan büyük olmalı');
  }
}

export function amountPerDecareParts(amount: number, unit: AmountUnit): AmountParts {
  assertAmount(amount);
  return { main: `${formatNumberTr(amount)} ${unitLabel(unit)}`, suffix: formats().perArea };
}

/** Tek satırlık metin: "2,5 KG/dekar" (WhatsApp metni ve listeler için). */
export function formatAmountPerDecare(amount: number, unit: AmountUnit): string {
  const { main, suffix } = amountPerDecareParts(amount, unit);
  return main + suffix;
}

/** Arazi büyüklüğü: "5 dekar" / kısa: "5 da". */
export function formatArea(decares: number, short = false): string {
  if (!Number.isFinite(decares) || decares <= 0) {
    throw new RangeError('Alan sıfırdan büyük olmalı');
  }
  return `${formatNumberTr(decares)} ${short ? 'da' : 'dekar'}`;
}

/**
 * Kullanıcının yazdığı Türkçe sayıyı okur: "2,5" → 2.5, "1.250" → 1250, "1.250,75" → 1250.75.
 * Geçersizse null döner.
 */
export function parseNumberTr(input: string): number | null {
  let s = input.trim().replace(/\s/g, '');
  // Ondalığı nokta olan dillerde ayırıcılar yer değiştirir: "1,250.75" → "1.250,75".
  if (formats().decimal === '.') s = s.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.'));
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$/.test(s)) {
    return null;
  }
  const n = Number(s.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Yazarken karışan ondalık ayırıcı kabul edilir ("2.5" ve "2,5"): sonda 1–2 hane varsa ondalıktır. */
export function parseLooseNumber(input: string): number | null {
  const s = input.trim().replace(/\s/g, '');
  return /^\d+[.,]\d{1,2}$/.test(s) ? Number(s.replace(',', '.')) : parseNumberTr(s);
}
