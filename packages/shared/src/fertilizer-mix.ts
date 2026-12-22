/**
 * Gübre Karışımı (Ramazan, 2026-12-13): hangi gübre hangisiyle aynı bidona konmaz. Salt okunur, sabit veri
 * (veritabanı yok). Çiftçiler genelde gübreleri tek bidonda karıştırıyor; kurallar yoğun stok çözeltisi içindir.
 *
 * Kurallar (kaynaklar: docs/GUBRE_KARISIMI.md):
 * - Kalsiyum + fosfat → karışmaz (kalsiyum fosfat çöker).
 * - Kalsiyum + sülfat → karışmaz (alçı / kalsiyum sülfat çöker).
 * - Magnezyum + fosfat → dikkat (pH 5'in altındaysa karışabilir; değilse çöker).
 * - Şelatsız mikro element tuzu (demir/çinko/mangan/bakır sülfat) + fosfat → karışmaz.
 * - Kükürt içerebilen ürün (ör. 12-0-40'ın bazı türleri) + kalsiyum → dikkat (etikete bakın).
 * - Biyostimülan/organik ürünler → bilgi yok (etiket ve kavanoz testi).
 * Planlama ekranına bağlı değildir (Ramazan: "planlama yazmaya eklemeyelim").
 */
import { productLabel } from './locale';
import { trFold } from './search';

export const FERT_MIX_CATEGORIES = ['npk', 'single', 'micro', 'acid', 'bio'] as const;
export type FertMixCategory = (typeof FERT_MIX_CATEGORIES)[number];
/**
 * Ekrandaki başlıklar gübre kataloğuyla aynı (KARARLAR 72): NPK formülleri ile saf gübreler tek başlıkta
 * ("NPK ve saf gübreler"). Kategoriler kurallar için ayrı kalır (NPK formülleri tek satırda toplanır).
 */
export const FERT_MIX_SECTIONS: readonly (readonly FertMixCategory[])[] = [
  ['npk', 'single'],
  ['micro'],
  ['acid'],
  ['bio'],
];

export type FertMixItem = {
  id: string;
  name: string;
  /** Aramada da bulunsun (formül, halk arasındaki ad). */
  aliases?: string[];
  category: FertMixCategory;
  /** Bizim merkezi kataloğumuzda var mı (yoksa yalnız bu tabloda). */
  inCatalog: boolean;
  ca?: boolean;
  mg?: boolean;
  /** Fosfat içerir (fosforlu NPK'lar dahil). */
  p?: boolean;
  /** Sülfat içerir. */
  s?: boolean;
  /** Şelatsız mikro element tuzu (demir/çinko/mangan/bakır sülfat). */
  metalSalt?: boolean;
  /** Bazı türleri kükürt içerir; kesin değil. */
  maybeS?: boolean;
  /** Karışım bilgisi yok (biyostimülan/organik). */
  unknown?: boolean;
};

const npk = (formula: string, inCatalog: boolean): FertMixItem => ({
  id: `npk-${formula}`,
  name: formula,
  aliases: ['npk', 'kompoze', 'suda çözünen'],
  category: 'npk',
  inCatalog,
  p: true,
});

export const FERT_MIX_ITEMS: readonly FertMixItem[] = [
  // NPK – suda çözünen (formülünde fosfor olanlar fosfat tarafındadır)
  npk('18-18-18', true),
  npk('20-20-20', true),
  npk('20-10-20', true),
  npk('17-7-21', true),
  npk('16-8-24', true),
  npk('15-30-15', true),
  npk('30-10-10', true),
  npk('10-40-10', true),
  npk('10-52-10', true),
  npk('15-15-15', true),
  npk('13-40-13', false),
  npk('19-19-19', true),
  npk('12-12-36', false),
  {
    id: 'npk-12-0-40',
    name: '12-0-40',
    aliases: ['npk', 'fosforsuz'],
    category: 'npk',
    inCatalog: true,
    maybeS: true,
  },
  // Tek ve iki besinli
  {
    id: 'kalsiyum-nitrat',
    name: 'Kalsiyum nitrat',
    aliases: ['15,5-0-0', 'cao'],
    category: 'single',
    inCatalog: true,
    ca: true,
  },
  // Kataloğa 2026-12-14'te giren kalsiyumlu ürünler (KARARLAR 66/72): kalsiyum kuralı aynen geçerli.
  {
    id: 'yogurt-kalsiyum',
    name: 'Yoğurt kalsiyum',
    aliases: ['yoğurt', 'jel kalsiyum'],
    category: 'single',
    inCatalog: true,
    ca: true,
  },
  {
    id: 'kalsiyum-bor',
    name: 'Kalsiyum-Bor',
    aliases: ['kalsiyum bor'],
    category: 'single',
    inCatalog: true,
    ca: true,
  },
  {
    id: 'kan',
    name: 'Kalsiyum amonyum nitrat (KAN)',
    aliases: ['can', 'kan 26'],
    category: 'single',
    inCatalog: false,
    ca: true,
  },
  {
    id: 'sivi-kalsiyum',
    name: 'Sıvı kalsiyum',
    aliases: ['kalsiyum klorür', 'kalsiyum'],
    category: 'single',
    inCatalog: true,
    ca: true,
  },
  { id: 'magnezyum-nitrat', name: 'Magnezyum nitrat', category: 'single', inCatalog: true, mg: true },
  {
    id: 'magnezyum-sulfat',
    name: 'Magnezyum sülfat',
    aliases: ['acı tuz', 'epsom'],
    category: 'single',
    inCatalog: true,
    mg: true,
    s: true,
  },
  {
    id: 'map',
    name: 'MAP (Monoamonyum fosfat)',
    aliases: ['12-61-0', 'monoamonyum fosfat'],
    category: 'single',
    inCatalog: true,
    p: true,
  },
  {
    id: 'mkp',
    name: 'MKP (Monopotasyum fosfat)',
    aliases: ['0-52-34', 'monopotasyum fosfat'],
    category: 'single',
    inCatalog: true,
    p: true,
  },
  {
    id: 'dap',
    name: 'DAP (Diamonyum fosfat)',
    aliases: ['18-46-0', 'diamonyum fosfat'],
    category: 'single',
    inCatalog: false,
    p: true,
  },
  {
    id: 'ure-fosfat',
    name: 'Üre fosfat',
    aliases: ['17-44-0'],
    category: 'single',
    inCatalog: false,
    p: true,
  },
  {
    id: 'potasyum-nitrat',
    name: 'Potasyum nitrat',
    aliases: ['13-0-46'],
    category: 'single',
    inCatalog: true,
  },
  {
    id: 'potasyum-sulfat',
    name: 'Potasyum sülfat',
    aliases: ['0-0-51', 'sop'],
    category: 'single',
    inCatalog: true,
    s: true,
  },
  {
    id: 'potasyum-klorur',
    name: 'Potasyum klorür',
    aliases: ['0-0-60', 'kcl'],
    category: 'single',
    inCatalog: false,
  },
  {
    id: 'seker-gubre',
    name: 'Şeker gübre (Amonyum sülfat)',
    aliases: ['amonyum sülfat', '21-0-0'],
    category: 'single',
    inCatalog: true,
    s: true,
  },
  { id: 'amonyum-nitrat', name: 'Amonyum nitrat', aliases: ['33-0-0'], category: 'single', inCatalog: false },
  { id: 'ure', name: 'Üre', aliases: ['46-0-0'], category: 'single', inCatalog: true },
  // Mikro elementler
  {
    id: 'demir-selat',
    name: 'Şelatlı demir',
    aliases: ['eddha', 'edta', 'demir'],
    category: 'micro',
    inCatalog: true,
  },
  {
    id: 'iz-element',
    name: 'İz element (şelatlı)',
    aliases: ['mikro element'],
    category: 'micro',
    inCatalog: true,
  },
  { id: 'cinko-selat', name: 'Çinko (şelatlı)', aliases: ['çinko edta'], category: 'micro', inCatalog: true },
  {
    id: 'bor',
    name: 'Bor (borik asit, boraks)',
    aliases: ['borik asit', 'boraks'],
    category: 'micro',
    inCatalog: true,
  },
  {
    id: 'demir-sulfat',
    name: 'Demir sülfat',
    aliases: ['demir'],
    category: 'micro',
    inCatalog: false,
    s: true,
    metalSalt: true,
  },
  { id: 'cinko-sulfat', name: 'Çinko sülfat', category: 'micro', inCatalog: false, s: true, metalSalt: true },
  {
    id: 'mangan-sulfat',
    name: 'Mangan sülfat',
    category: 'micro',
    inCatalog: false,
    s: true,
    metalSalt: true,
  },
  {
    id: 'bakir-sulfat',
    name: 'Bakır sülfat',
    aliases: ['göztaşı'],
    category: 'micro',
    inCatalog: false,
    s: true,
    metalSalt: true,
  },
  // Asitler
  {
    id: 'fosforik-asit',
    name: 'Fosforik asit',
    aliases: ['fosfor'],
    category: 'acid',
    inCatalog: true,
    p: true,
  },
  { id: 'nitrik-asit', name: 'Nitrik asit', category: 'acid', inCatalog: true },
  {
    id: 'sulfurik-asit',
    name: 'Sülfürik asit',
    aliases: ['kükürt asidi'],
    category: 'acid',
    inCatalog: true,
    s: true,
  },
  // Biyostimülan / organik
  { id: 'humik', name: 'Humik asit', category: 'bio', inCatalog: true, unknown: true },
  { id: 'fulvik', name: 'Fulvik asit', category: 'bio', inCatalog: true, unknown: true },
  { id: 'amino', name: 'Amino asit', category: 'bio', inCatalog: true, unknown: true },
  { id: 'deniz-yosunu', name: 'Deniz yosunu', category: 'bio', inCatalog: true, unknown: true },
];

export type FertMixLevel = 'ok' | 'caution' | 'no' | 'unknown';
export type FertMixReason =
  'caPhosphate' | 'caSulfate' | 'caMaybeSulfate' | 'mgPhosphate' | 'metalPhosphate' | 'unknown';
export type FertMixResult = { level: FertMixLevel; reason: FertMixReason | null };

const RANK: Record<FertMixLevel, number> = { no: 3, caution: 2, unknown: 1, ok: 0 };

/** Tek yönlü kontrol: a'nın b ile sorunu. */
function oneWay(a: FertMixItem, b: FertMixItem): FertMixResult {
  if (a.ca && b.p) return { level: 'no', reason: 'caPhosphate' };
  if (a.ca && b.s) return { level: 'no', reason: 'caSulfate' };
  if (a.metalSalt && b.p) return { level: 'no', reason: 'metalPhosphate' };
  if (a.mg && b.p) return { level: 'caution', reason: 'mgPhosphate' };
  if (a.ca && b.maybeS) return { level: 'caution', reason: 'caMaybeSulfate' };
  return { level: 'ok', reason: null };
}

/** İki gübre aynı bidonda karışır mı? Simetrik: (a, b) ile (b, a) aynı sonucu verir. */
export function fertMixCompat(a: FertMixItem, b: FertMixItem): FertMixResult {
  if (a.id === b.id) return { level: 'ok', reason: null };
  const x = oneWay(a, b);
  const y = oneWay(b, a);
  const worst = RANK[y.level] > RANK[x.level] ? y : x;
  if (worst.level === 'no') return worst;
  if (a.unknown || b.unknown) return { level: 'unknown', reason: 'unknown' };
  return worst;
}

export type FertMixGroups = Record<FertMixLevel, { item: FertMixItem; reason: FertMixReason | null }[]>;

/** Seçilen gübreye göre diğerleri: koymayın / dikkat / bilgi yok / karışır (her grup adına göre sıralı). */
export function fertMixGroups(
  selected: FertMixItem,
  items: readonly FertMixItem[] = FERT_MIX_ITEMS,
): FertMixGroups {
  const out: FertMixGroups = { no: [], caution: [], unknown: [], ok: [] };
  for (const item of items) {
    if (item.id === selected.id) continue;
    const r = fertMixCompat(selected, item);
    out[r.level].push({ item, reason: r.reason });
  }
  return out;
}

/** İki bidon olursa hangi bidona: A (kalsiyum tarafı), B (fosfat/sülfat tarafı), ikisi de olur, ya da bilinmez. */
export type FertMixSide = 'A' | 'B' | 'both' | 'unknown';
export function fertMixSide(item: FertMixItem): FertMixSide {
  if (item.unknown) return 'unknown';
  if (item.ca) return 'A';
  if (item.p || item.s) return 'B';
  if (item.mg) return 'A';
  if (item.id === 'demir-selat') return 'A';
  return 'both';
}

/** Ad, formül veya halk arasındaki adla arama (Türkçe karaktersiz). */
/**
 * Seçim listesi: 2+ ürünlü bölümler başlıkla, tek ürünlüler en altta başlıksız ve alfabetik (KARARLAR 77, katalogla aynı).
 * headed=false (arama) iken hepsi başlıklı kalır.
 */
export function fertMixPickList(
  found: readonly FertMixItem[],
  searching: boolean,
): { sections: { category: FertMixItem['category']; items: FertMixItem[] }[]; singles: FertMixItem[] } {
  const all = FERT_MIX_SECTIONS.map((sec) => ({
    category: sec[0]!,
    items: found.filter((i) => sec.includes(i.category)),
  })).filter((s) => s.items.length > 0);
  if (searching) return { sections: all, singles: [] };
  return {
    sections: all.filter((s) => s.items.length > 1),
    singles: all
      .filter((s) => s.items.length === 1)
      .flatMap((s) => s.items)
      .sort((a, b) => productLabel(a.name).localeCompare(productLabel(b.name), 'tr')),
  };
}

export function searchFertMix(query: string, items: readonly FertMixItem[] = FERT_MIX_ITEMS): FertMixItem[] {
  const q = trFold(query);
  if (!q) return [...items];
  return items.filter((i) =>
    [i.name, productLabel(i.name), ...(i.aliases ?? [])].some((t) => (trFold(t) ?? '').includes(q)),
  );
}

export const getFertMixItem = (id: string | null | undefined): FertMixItem | null =>
  FERT_MIX_ITEMS.find((i) => i.id === id) ?? null;

export type FertMixRow = {
  key: string;
  /** Tek gübre satırında o gübre; birleşik NPK satırında null. */
  item: FertMixItem | null;
  /** Birleşik NPK satırında formüller. */
  names: string[];
  reason: FertMixReason | null;
};

/** Ekran için: aynı gerekçeli NPK formülleri tek satırda toplanır (liste kısa kalsın). */
export function fertMixRows(list: FertMixGroups[FertMixLevel]): FertMixRow[] {
  const rows: FertMixRow[] = [];
  const npkByReason = new Map<string, FertMixRow>();
  for (const { item, reason } of list) {
    if (item.category === 'npk') {
      const k = `npk:${reason ?? ''}`;
      const row = npkByReason.get(k);
      if (row) {
        row.names.push(item.name);
        continue;
      }
      const r: FertMixRow = { key: k, item, names: [item.name], reason };
      npkByReason.set(k, r);
      rows.push(r);
    } else rows.push({ key: item.id, item, names: [item.name], reason });
  }
  for (const r of rows) if (r.names.length > 1) r.item = null;
  return rows;
}
