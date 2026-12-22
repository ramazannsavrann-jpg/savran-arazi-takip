import { HOME_COUNTRY } from './country';
import { formatNumberTr } from './format';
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

/** Kayıttaki dekar başına miktar → ekrandaki birim başına. */
export function doseInUnit(perDecare: number): number {
  const k = formats().decaresPerUnit;
  return k === 1 ? perDecare : round2(perDecare * k);
}
