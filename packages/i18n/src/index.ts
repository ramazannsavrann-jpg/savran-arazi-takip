import { countryList as listOf, countryName as nameOf } from './countries';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import type { Messages } from './messages';
import productsDe from './products.de.json';
import productsEn from './products.en.json';
import productsEs from './products.es.json';
import productsFr from './products.fr.json';
import productsIt from './products.it.json';
import productsPt from './products.pt.json';
import { pt } from './pt';
import { tr as turkish } from './tr';
import { decaresPerUnit, usingPounds } from './units';

export type { HelpItem, HelpSection, Messages } from './messages';
export { areaUnit, setAreaUnit, type AreaUnit } from './units';

/** Sayı, tarih ve gübre adı yazımı; setLang'dan sonra @savran/shared setFormats'a verilir. */
export type LangFormats = {
  decimal: ',' | '.';
  group: '.' | ',' | ' ';
  date: 'dots' | 'slash' | 'words';
  gram: string;
  months: readonly string[];
  products: Readonly<Record<string, string>>;
};

/** Hazır diller ve kendi dillerindeki adları. Yeni dil: metin dosyası + buraya bir satır. */
const ALL = {
  tr: {
    name: 'Türkçe',
    messages: turkish as Messages,
    formats: { decimal: ',', group: '.', date: 'dots', gram: 'gr', months: [], products: {} },
  },
  en: {
    name: 'English',
    messages: en,
    formats: {
      decimal: '.',
      group: ',',
      date: 'words',
      gram: 'g',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      products: productsEn,
    },
  },
  es: {
    name: 'Español',
    messages: es,
    formats: { decimal: ',', group: '.', date: 'slash', gram: 'g', months: [], products: productsEs },
  },
  de: {
    name: 'Deutsch',
    messages: de,
    formats: { decimal: ',', group: '.', date: 'dots', gram: 'g', months: [], products: productsDe },
  },
  fr: {
    name: 'Français',
    messages: fr,
    formats: { decimal: ',', group: ' ', date: 'slash', gram: 'g', months: [], products: productsFr },
  },
  pt: {
    name: 'Português',
    messages: pt,
    formats: { decimal: ',', group: '.', date: 'slash', gram: 'g', months: [], products: productsPt },
  },
  it: {
    name: 'Italiano',
    messages: it,
    formats: { decimal: ',', group: '.', date: 'slash', gram: 'g', months: [], products: productsIt },
  },
} as const satisfies Record<string, { name: string; messages: Messages; formats: LangFormats }>;
export type Lang = keyof typeof ALL;
export const LANGS = Object.keys(ALL) as Lang[];
export const langName = (l: Lang): string => ALL[l].name;
export const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in ALL;

/**
 * Ekrandaki dilin metinleri. Canlı bağdır: setLang ile değişir, bu yüzden dosya düzeyinde `const t = tr.x` YAZILMAZ
 * (eski dilde kalır; test denetler). Uygulama dili değiştirince ekranlar baştan çizilir.
 */
export let tr: Messages = ALL.tr.messages;
let current: Lang = 'tr';
export const lang = (): Lang => current;
export function setLang(l: Lang): void {
  current = l;
  tr = ALL[l].messages;
}

/** Telefonun / tarayıcının dilleri (tercih sırasıyla) → uygulama dili; hiçbiri yoksa İngilizce (KARARLAR 88). */
export function pickLang(locales: readonly (string | null | undefined)[]): Lang {
  for (const l of locales) {
    const code = l?.split(/[-_]/)[0]?.toLowerCase();
    if (isLang(code)) return code;
  }
  return 'en';
}

/** O anki dilin yazım kuralları (birim eki dahil). */
export const langFormats = (): LangFormats & {
  perArea: string;
  decaresPerUnit: number;
  pounds: boolean;
} => ({
  ...ALL[current].formats,
  perArea: tr.plan.perDecare,
  decaresPerUnit: decaresPerUnit(),
  pounds: usingPounds(),
});

export const countryName = (code: string, l: Lang = current): string => nameOf(code, l);
export const countryList = (l: Lang = current) => listOf(l);
