import names from './countries.json';

/** Ülke adları (ISO 3166-1 kodu → ad), uygulamanın yedi dilinde. Kaynak: Unicode CLDR (Node Intl ile üretildi). */
export type CountryLang = keyof typeof names;

export function countryName(code: string, lang: CountryLang = 'tr'): string {
  return (names[lang] as Record<string, string>)[code] ?? code;
}

const lists: Partial<Record<CountryLang, { code: string; name: string }[]>> = {};
/** Ada göre sıralı bütün ülkeler. */
export function countryList(lang: CountryLang = 'tr'): { code: string; name: string }[] {
  return (lists[lang] ??= Object.entries(names[lang])
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name, lang)));
}
