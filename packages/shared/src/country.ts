/** Ülke kuralları: dile göre değil, bayinin kayıtlı ülkesine göre (KARARLAR 84). */
export const HOME_COUNTRY = 'TR';

/**
 * İlaç Bilgisi (yararlı böcek dahil) yalnız Türkiye verisidir; başka ülkenin bayisinde ve çiftçisinde görünmez.
 * Çiftçi: bağlı olduğu bayilerden biri Türkiye'deyse görünür; bayisi yoksa telefonun ülkesine bakılır.
 */
export function showsPesticides(dealerCountries: readonly string[], deviceCountry: string | null): boolean {
  if (dealerCountries.length > 0) return dealerCountries.includes(HOME_COUNTRY);
  return deviceCountry === null || deviceCountry === HOME_COUNTRY;
}
