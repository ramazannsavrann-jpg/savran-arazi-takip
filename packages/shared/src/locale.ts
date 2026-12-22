/**
 * Ekrandaki dilin yazım kuralları. Uygulama dili seçilince setFormats ile bir kez verilir (metinler @savran/i18n'de;
 * bu paket oraya bağlı değildir). Verilmezse Türkçe.
 */
export type Formats = {
  decimal: ',' | '.';
  /** Binlik ayırıcı: '.', ',' ya da boşluk (Fransızca). */
  group: '.' | ',' | ' ';
  /** dots: 7.12.2026 · slash: 07/12/2026 · words: 7 Dec 2026 (gün/ay sırası karışmasın diye İngilizcede ay adıyla). */
  date: 'dots' | 'slash' | 'words';
  months: readonly string[];
  /** Gram kısaltması. */
  gram: string;
  /** "/dekar" */
  perArea: string;
  /** Ekrandaki alan birimi kaç dekar: dekar 1, hektar 10, akre 4,0468564224. Veritabanında her zaman dekar durur. */
  decaresPerUnit: number;
  /** Kilo yerine libre (lb): yalnız akre + libre kullanan ülke (KARARLAR 109). */
  pounds: boolean;
  /** Merkezi katalogdaki Türkçe gübre adı → bu dildeki ad (yoksa ad olduğu gibi). */
  products: Readonly<Record<string, string>>;
};

let current: Formats = {
  decimal: ',',
  group: '.',
  date: 'dots',
  months: [],
  gram: 'gr',
  perArea: '/dekar',
  decaresPerUnit: 1,
  pounds: false,
  products: {},
};
export const formats = (): Formats => current;
export function setFormats(f: Formats): void {
  current = f;
}

/** Gübre adı ekrandaki dilde. Bayinin kendi yazdığı ürün adları sözlükte olmadığı için değişmez. */
export function productLabel(name: string): string {
  return current.products[name] ?? name;
}
