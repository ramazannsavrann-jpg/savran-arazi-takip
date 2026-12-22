import { HOME_COUNTRY } from './country';
import { formatNumberTr, type AmountUnit } from './format';
import { formats } from './locale';

/**
 * Alan birimi (KARARLAR 107). Veritabanında alan hep dekar, miktar hep dekar başınadır; birim yalnız ekranda ve yazarken
 * çevrilir. Türkiye'de birim her zaman dekar olduğu için hiçbir değer değişmez.
 */
export type AreaUnit = 'decare' | 'hectare' | 'acre';
export const AREA_UNITS: readonly AreaUnit[] = ['decare', 'hectare', 'acre'];

/** Dekar (dönüm / stremma / dunam) kullanılan ve akre kullanılan ülkeler; geri kalanı hektar. */
const DECARE = ['TR', 'CY', 'BG', 'GR', 'MK', 'NO', 'IL', 'PS', 'JO', 'LB', 'SY'];
const ACRE = ['US', 'IN', 'PK', 'BD', 'LK', 'KE', 'UG', 'GH', 'JM', 'TT', 'BZ', 'GY'];

/** Türkiye'de seçim yoktur, dekardır; yurt dışında kullanıcının seçtiği, seçmediyse ülkenin birimi. */
export function areaUnitFor(country: string | null, chosen: string | null): AreaUnit {
  if (country === null || country === HOME_COUNTRY) return 'decare';
  if (AREA_UNITS.includes(chosen as AreaUnit)) return chosen as AreaUnit;
  return DECARE.includes(country) ? 'decare' : ACRE.includes(country) ? 'acre' : 'hectare';
}

/** Çevrilen değer 2 haneye yuvarlanır (kayıttaki yuvarlama ekrana yansımasın); dekarda dokunulmaz. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Kayıttaki alan (dekar) → ekrandaki birimde sayı. */
export function areaInUnit(decares: number): number {
  const k = formats().decaresPerUnit;
  return k === 1 ? decares : round2(decares / k);
}
export const formatAreaNumber = (decares: number): string => formatNumberTr(areaInUnit(decares));

/** Libre ile ölçülen ülkeler. Yalnız akreyle birlikte: "lb/akre". Hektar ya da dekar seçilirse kilo yazar. */
const POUND = ['US', 'BZ', 'JM'];
const KG_PER_POUND = 0.45359237;
export const usesPounds = (country: string | null, unit: AreaUnit): boolean =>
  unit === 'acre' && country !== null && POUND.includes(country);

/** Ekrandaki "miktar / alan" birimi, kayıttaki (kg, g, L / dekar) birimin kaç katı. */
function doseFactor(unit: AmountUnit): number {
  const f = formats();
  return f.pounds && unit === 'kg' ? KG_PER_POUND / f.decaresPerUnit : 1 / f.decaresPerUnit;
}

/** Kayıttaki dekar başına miktar → ekrandaki birim başına. */
export function doseInUnit(perDecare: number, unit: AmountUnit): number {
  const k = doseFactor(unit);
  return k === 1 ? perDecare : round2(perDecare / k);
}
/** Ekrandaki birim başına yazılan miktar → dekar başına (kayıt). */
export const doseToDecare = (typed: number, unit: AmountUnit): number => typed * doseFactor(unit);
