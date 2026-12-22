/** Alan birimi, bayinin ülkesine göre (KARARLAR 84). Metinler birimi buradan alır; şimdilik her yerde dekar. */
export type AreaUnit = 'decare' | 'hectare' | 'acre';
export type UnitWords = { one: string; many: string; short: string };

let current: AreaUnit = 'decare';
export const areaUnit = (): AreaUnit => current;
export function setAreaUnit(unit: AreaUnit): void {
  current = unit;
}
