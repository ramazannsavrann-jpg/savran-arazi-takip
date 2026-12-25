import { formatNumberTr, parseLooseNumber } from './format';
import { formats } from './locale';

/**
 * Çiftçi satış takibi — "Satışlarım" (ISTEKLER 32, KARARLAR 90). Yalnız çiftçinin kendi bilgisi; bayi ve yönetici görmez.
 * Net = miktar × birim fiyat − komisyon. Komisyon dışında kesinti yok.
 * Hesaplar kuruş (1/100) tamsayısıyla yapılır: kayan nokta hatası birikmez.
 */

export const SALE_UNITS = ['kg', 'lb', 'kasa', 'adet'] as const;
export type SaleUnit = (typeof SALE_UNITS)[number];
/** Seçilebilen birimler: planda lb görülen ülkede kg yerine lb (KARARLAR 109). Eski kayıt kendi birimiyle kalır. */
export function saleUnits(current?: SaleUnit): SaleUnit[] {
  const hidden = formats().pounds ? 'kg' : 'lb';
  return SALE_UNITS.filter((u) => u !== hidden || u === current);
}
/** Son kullanılan birim bu ülkede seçilemiyorsa karşılığı (kg ↔ lb). */
export function defaultSaleUnit(last?: SaleUnit): SaleUnit {
  const weight = formats().pounds ? 'lb' : 'kg';
  return last && saleUnits().includes(last) ? last : weight;
}
export const SALE_CHANNELS = ['broker', 'direct'] as const;
export type SaleChannel = (typeof SALE_CHANNELS)[number];

export function isSaleUnit(v: string): v is SaleUnit {
  return (SALE_UNITS as readonly string[]).includes(v);
}
export function isSaleChannel(v: string): v is SaleChannel {
  return (SALE_CHANNELS as readonly string[]).includes(v);
}

export type SaleCore = {
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  channel: SaleChannel;
  /** Komisyon oranı (%); direkt satışta her zaman 0. */
  commissionPct: number;
};

export type SaleAmounts = { gross: number; commission: number; net: number };

const cents = (n: number) => Math.round(n * 100 * (1 + Number.EPSILON));

/** Tek satışın brüt, komisyon ve net tutarı (2 haneye yuvarlı). */
export function saleAmounts(s: Omit<SaleCore, 'unit'>): SaleAmounts {
  const gross = cents(s.quantity * s.unitPrice);
  const pct = s.channel === 'direct' ? 0 : s.commissionPct;
  const commission = Math.round((gross * pct) / 100);
  return { gross: gross / 100, commission: commission / 100, net: (gross - commission) / 100 };
}

export type SeasonTotals = {
  /** Birime göre toplam miktar (kg, lb, kasa, adet ayrı). Yalnız satış olan birimler. */
  quantities: { unit: SaleUnit; quantity: number; averagePrice: number }[];
  gross: number;
  commission: number;
  net: number;
  count: number;
};

/** Kart içi özet: toplam miktar ve ortalama fiyat (birim başına, miktarla ağırlıklı), toplam komisyon, net. */
export function seasonTotals(sales: SaleCore[]): SeasonTotals {
  let gross = 0;
  let commission = 0;
  const byUnit = new Map<SaleUnit, { q: number; g: number }>();
  for (const s of sales) {
    const a = saleAmounts(s);
    gross += cents(a.gross);
    commission += cents(a.commission);
    const u = byUnit.get(s.unit) ?? { q: 0, g: 0 };
    u.q += s.quantity;
    u.g += cents(a.gross);
    byUnit.set(s.unit, u);
  }
  const quantities = SALE_UNITS.filter((u) => byUnit.has(u)).map((unit) => {
    const u = byUnit.get(unit)!;
    const q = Math.round(u.q * 100) / 100;
    return { unit, quantity: q, averagePrice: q > 0 ? Math.round(u.g / q) / 100 : 0 };
  });
  return {
    quantities,
    gross: gross / 100,
    commission: commission / 100,
    net: (gross - commission) / 100,
    count: sales.length,
  };
}

/** Sezon devam ediyor mu: bitiş günü bugün ya da sonra. Tarihler "YYYY-AA-GG". */
export function isSeasonActive(endsOn: string, today: string): boolean {
  return endsOn >= today;
}

/** Satış tarihi sezon bitişinden sonraysa "Eski sezona mı, yeni sezona mı?" sorulur. */
export function needsSeasonQuestion(soldOn: string, endsOn: string): boolean {
  return soldOn > endsOn;
}

/**
 * Yeni sezon adı önerisi (önceki addan): içinde yıl varsa yıl bir artar ("Biber 2026" → "Biber 2027");
 * sonda sayı varsa o artar ("Domates 2" → "Domates 3"); yoksa sona " 2" eklenir.
 */
export function suggestNextSeasonName(previous: string): string {
  const name = previous.trim().replace(/\s+/g, ' ');
  if (!name) return '';
  const year = /(19|20)\d{2}(?!.*(19|20)\d{2})/.exec(name);
  if (year) {
    const y = Number(year[0]);
    return name.slice(0, year.index) + String(y + 1) + name.slice(year.index + 4);
  }
  const tail = /(\d+)$/.exec(name);
  if (tail) return name.slice(0, tail.index) + String(Number(tail[1]) + 1);
  return `${name} 2`;
}

/** Sezon adı: 1–80 karakter, boşluklar sadeleşir. Geçersizse null. */
export function cleanSeasonName(input: string): string | null {
  const s = input.trim().replace(/\s+/g, ' ');
  return s.length >= 1 && s.length <= 80 ? s : null;
}

/** Miktar / fiyat okur ("1.250", "12,5", yaşlı kullanıcının "12.5"si). Fiyat 0 olabilir, miktar olamaz. */
export function parseSaleNumber(input: string, { allowZero = false } = {}): number | null {
  const s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  const n = parseLooseNumber(s);
  if (n === null || !Number.isFinite(n) || n < 0 || (!allowZero && n === 0) || n >= 1e9) return null;
  return Math.round(n * 100) / 100;
}

/** Komisyon oranı: 0–100, en fazla 2 hane ("8", "8,5", "%8"). */
export function parseCommissionPct(input: string): number | null {
  const s = input.trim().replace(/^%/, '').replace(/%$/, '').trim();
  if (!s) return null;
  const n = parseSaleNumber(s, { allowZero: true });
  return n !== null && n <= 100 ? n : null;
}

/** Ülke anlaşılamadı: para birimi yazılmaz, yalnız sayı (ISO 4217 "para birimi yok" kodu; veritabanına da böyle kaydedilir). */
export const NO_CURRENCY = 'XXX';

/** Para birimi → kullanan ülkeler (CLDR; bütün ülkeler). Bulgaristan 2026'dan beri euro. */
const REGIONS_BY_CURRENCY: Record<string, string> = {
  AED: 'AE',
  AFN: 'AF',
  ALL: 'AL',
  AMD: 'AM',
  AOA: 'AO',
  ARS: 'AR',
  AUD: 'AU CC CX KI NF NR TV',
  AWG: 'AW',
  AZN: 'AZ',
  BAM: 'BA',
  BBD: 'BB',
  BDT: 'BD',
  BHD: 'BH',
  BIF: 'BI',
  BMD: 'BM',
  BND: 'BN',
  BOB: 'BO',
  BRL: 'BR',
  BSD: 'BS',
  BTN: 'BT',
  BWP: 'BW',
  BYN: 'BY',
  BZD: 'BZ',
  CAD: 'CA',
  CDF: 'CD',
  CHF: 'CH LI',
  CLP: 'CL',
  CNY: 'CN',
  COP: 'CO',
  CRC: 'CR',
  CUP: 'CU',
  CVE: 'CV',
  CZK: 'CZ',
  DJF: 'DJ',
  DKK: 'DK FO GL',
  DOP: 'DO',
  DZD: 'DZ',
  EGP: 'EG',
  ERN: 'ER',
  ETB: 'ET',
  EUR: 'AD AT AX BE BG BL CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM VA XK YT',
  FJD: 'FJ',
  FKP: 'FK',
  GBP: 'GB GG IM JE',
  GEL: 'GE',
  GHS: 'GH',
  GIP: 'GI',
  GMD: 'GM',
  GNF: 'GN',
  GTQ: 'GT',
  GYD: 'GY',
  HKD: 'HK',
  HNL: 'HN',
  HTG: 'HT',
  HUF: 'HU',
  IDR: 'ID',
  ILS: 'IL PS',
  INR: 'IN',
  IQD: 'IQ',
  IRR: 'IR',
  ISK: 'IS',
  JMD: 'JM',
  JOD: 'JO',
  JPY: 'JP',
  KES: 'KE',
  KGS: 'KG',
  KHR: 'KH',
  KMF: 'KM',
  KPW: 'KP',
  KRW: 'KR',
  KWD: 'KW',
  KYD: 'KY',
  KZT: 'KZ',
  LAK: 'LA',
  LBP: 'LB',
  LKR: 'LK',
  LRD: 'LR',
  LSL: 'LS',
  LYD: 'LY',
  MAD: 'EH MA',
  MDL: 'MD',
  MGA: 'MG',
  MKD: 'MK',
  MMK: 'MM',
  MNT: 'MN',
  MOP: 'MO',
  MRU: 'MR',
  MUR: 'MU',
  MVR: 'MV',
  MWK: 'MW',
  MXN: 'MX',
  MYR: 'MY',
  MZN: 'MZ',
  NAD: 'NA',
  NGN: 'NG',
  NIO: 'NI',
  NOK: 'NO SJ',
  NPR: 'NP',
  NZD: 'CK NU NZ PN TK',
  OMR: 'OM',
  PAB: 'PA',
  PEN: 'PE',
  PGK: 'PG',
  PHP: 'PH',
  PKR: 'PK',
  PLN: 'PL',
  PYG: 'PY',
  QAR: 'QA',
  RON: 'RO',
  RSD: 'RS',
  RUB: 'RU',
  RWF: 'RW',
  SAR: 'SA',
  SBD: 'SB',
  SCR: 'SC',
  SDG: 'SD',
  SEK: 'SE',
  SGD: 'SG',
  SHP: 'SH',
  SLE: 'SL',
  SOS: 'SO',
  SRD: 'SR',
  SSP: 'SS',
  STN: 'ST',
  SYP: 'SY',
  SZL: 'SZ',
  THB: 'TH',
  TJS: 'TJ',
  TMT: 'TM',
  TND: 'TN',
  TOP: 'TO',
  TRY: 'TR',
  TTD: 'TT',
  TWD: 'TW',
  TZS: 'TZ',
  UAH: 'UA',
  UGX: 'UG',
  USD: 'AS BQ EC FM GU IO MH MP PR PW SV TC TL US VG VI ZW',
  UYU: 'UY',
  UZS: 'UZ',
  VES: 'VE',
  VND: 'VN',
  VUV: 'VU',
  WST: 'WS',
  XAF: 'CF CG CM GA GQ TD',
  XCD: 'AG AI DM GD KN LC MS VC',
  XCG: 'CW SX',
  XOF: 'BF BJ CI GW ML NE SN TG',
  XPF: 'NC PF WF',
  YER: 'YE',
  ZAR: 'ZA',
  ZMW: 'ZM',
};
const CURRENCY_BY_REGION: Record<string, string> = Object.fromEntries(
  Object.entries(REGIONS_BY_CURRENCY).flatMap(([currency, regions]) =>
    regions.split(' ').map((region) => [region, currency]),
  ),
);

/** Ülke kodundan para birimi; bilinmiyorsa NO_CURRENCY. */
export function currencyForRegion(region: string | null | undefined): string {
  return CURRENCY_BY_REGION[(region ?? '').toUpperCase()] ?? NO_CURRENCY;
}

/** Telefonun yerel ayarından para birimi. Ülkesiz Türkçe ayar ("tr") Türkiye sayılır. */
export function currencyForLocale(locale: string | null | undefined): string {
  return currencyForRegion(regionOfLocale(locale) ?? (/^tr\b/i.test(locale ?? '') ? 'TR' : null));
}

/** "tr-TR", "de_DE", "pt-BR", "en-US@calendar=…", "es-419" → ülke kodu (2 harf) ya da null. */
export function regionOfLocale(locale: string | null | undefined): string | null {
  const parts = (locale ?? '').split('@')[0]!.split(/[-_]/);
  for (const p of parts.slice(1)) if (/^[A-Za-z]{2}$/.test(p)) return p.toUpperCase();
  return null;
}

const SYMBOL: Record<string, string> = { TRY: '₺', EUR: '€', USD: '$', GBP: '£' };

/** Para: "12.500,75 ₺", "980 €", simgesi yazılı olmayan birimde kod ("1.000 BRL"), birim yoksa yalnız sayı. Kuruş varsa 2 hane yazılır. */
export function formatMoney(amount: number, currency: string): string {
  const rounded = Math.round(amount * 100 * (1 + Number.EPSILON)) / 100;
  const hasCents = Math.round(Math.abs(rounded) * 100) % 100 !== 0;
  let text = formatNumberTr(rounded, 2);
  if (hasCents && !/[.,]\d{2}$/.test(text)) text += '0';
  if (currency === NO_CURRENCY) return text;
  const symbol = SYMBOL[currency];
  // İngilizcede simge önde: "$12.50".
  return symbol && formats().decimal === '.' ? `${symbol}${text}` : `${text} ${symbol ?? currency}`;
}

/** Toplam net, para birimine göre ayrı (bir çiftçinin farklı para birimli sezonu olabilir). */
export function totalsByCurrency(
  items: { currency: string; net: number }[],
): { currency: string; net: number }[] {
  const m = new Map<string, number>();
  for (const i of items) m.set(i.currency, (m.get(i.currency) ?? 0) + cents(i.net));
  return [...m.entries()].map(([currency, c]) => ({ currency, net: c / 100 }));
}
