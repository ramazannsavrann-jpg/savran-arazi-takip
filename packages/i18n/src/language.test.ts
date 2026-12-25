import {
  currencyForRegion,
  FERT_MIX_ITEMS,
  formatAmountPerDecare,
  formatNumberTr,
  formatTrDate,
  NO_CURRENCY,
  parseDecare,
  parseDose,
  productLabel,
  setFormats,
} from '@savran/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { countryList, LANGS, langFormats, pickLang, setAreaUnit, setLang, tr, type Lang } from './index';
import { tr as turkish } from './tr';

const use = (l: Lang) => {
  setLang(l);
  setFormats(langFormats());
};
afterEach(() => {
  setAreaUnit('decare');
  use('tr');
});

/** "a.b.c" → yazı ya da örnek değerle çağrılmış fonksiyon. */
function flat(o: unknown, path = '', out = new Map<string, string>()): Map<string, string> {
  if (typeof o === 'string') out.set(path, o);
  else if (typeof o === 'function') {
    const f = o as (...a: unknown[]) => unknown;
    try {
      out.set(path, String(f(5, 7, 9)));
    } catch {
      out.set(path, String(f('5', '7', '9'))); // yazı bekleyen fonksiyon
    }
  } else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flat(v, `${path}.${k}`, out);
  return out;
}

describe('diller', () => {
  it('telefonun dili; hazır değilse İngilizce', () => {
    expect(pickLang(['tr-TR', 'en-US'])).toBe('tr');
    expect(pickLang(['en_GB'])).toBe('en');
    expect(pickLang(['ja-JP', 'tr-TR'])).toBe('tr');
    expect(pickLang(['ja-JP'])).toBe('en');
    expect(pickLang([null])).toBe('en');
  });

  it.each(LANGS.filter((l) => l !== 'tr'))('%s: Türkçe yazı kalmamış, değerler yerinde', (l) => {
    use(l);
    // Yönetici paneli ve İlaç Bilgisi bilerek Türkçe (yalnız Türkiye).
    const skip = /^\.(admin|pesticides|help)\./;
    const base = flat(turkish);
    const other = flat(tr);
    for (const [k, v] of other) {
      if (skip.test(k)) continue;
      expect(v, k).not.toMatch(/[ğışİĞŞ]/);
      expect(v === '', k).toBe(base.get(k) === '');
      // Fonksiyona verilen sayılar çeviride kaybolmamış.
      for (const n of ['5', '7', '9'])
        if (base.has(k) && base.get(k)!.includes(n) && !/\d/.test(base.get(k)!.replace(/[579]/g, '')))
          expect(v, k).toContain(n);
    }
  });

  it.each(LANGS)('%s: hektar seçilince hiçbir yazıda dekar kalmaz', (l) => {
    setAreaUnit('hectare');
    use(l);
    for (const [k, v] of flat(tr))
      if (!/^\.(admin|pesticides|areaUnit|web\.intro)\./.test(k)) expect(v, k).not.toMatch(/d[eé]c?k?[aá]r/i);
    expect(tr.plan.perDecare).toMatch(/hektar|hect[aá]r|ettaro/i);
  });

  it('İngilizce sayı, tarih ve miktar', () => {
    use('en');
    expect(formatNumberTr(1250.5)).toBe('1,250.5');
    expect(formatAmountPerDecare(2.5, 'g')).toBe('2.5 g/decare');
    expect(formatTrDate('2026-12-07')).toBe('7 Dec 2026');
    expect(parseDose('2.5')).toBe(2.5);
    expect(parseDose('2,5')).toBe(2.5);
    expect(parseDose('1,250')).toBe(1250);
    expect(parseDecare('1,250.5')).toBe(1250.5);
    use('tr');
    expect(formatNumberTr(1250.5)).toBe('1.250,5');
    expect(parseDose('1.250')).toBe(1250);
  });

  it('diğer dillerde sayı, tarih ve miktar', () => {
    use('de');
    expect(formatNumberTr(1250.5)).toBe('1.250,5');
    expect(formatTrDate('2026-12-07')).toBe('7.12.2026');
    expect(formatAmountPerDecare(2.5, 'g')).toBe('2,5 g/Dekar');
    use('fr');
    expect(formatNumberTr(1250.5)).toMatch(/^1\s250,5$/);
    expect(parseDecare('1 250,5')).toBe(1250.5);
    expect(formatTrDate('2026-12-07')).toBe('07/12/2026');
  });

  it.each(LANGS.filter((l) => l !== 'tr'))('%s: karışım tablosundaki gübre adları çevrilmiş', (l) => {
    use(l);
    for (const i of FERT_MIX_ITEMS)
      expect(productLabel(i.name), i.name).not.toMatch(/[ğışİĞŞ]|asit|yum|Çinko/);
  });

  it('İngilizce yazılar Amerikan İngilizcesi (KARARLAR 117)', () => {
    use('en');
    const british =
      /colour|catalogue|sulph|cancell|neighbour|courgette|aubergine|\bgrey|centre|licence|(author|organ|recogn|personal)is(e|ing|ation)/i;
    for (const [k, v] of flat({ messages: tr, products: langFormats().products }))
      expect(v, k).not.toMatch(british);
  });

  it('listedeki her ülkenin para birimi var', () => {
    // Antarktika'nın para birimi yok.
    for (const { code } of countryList())
      if (code !== 'AQ') expect(currencyForRegion(code), code).not.toBe(NO_CURRENCY);
  });
});
