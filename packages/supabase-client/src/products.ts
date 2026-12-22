/**
 * Gübre kataloğu: merkezi ürünler (herkes) + bayinin kendi ürünleri (yalnız o bayi). RLS sunucuda.
 */
import { productLabel, trFold, type AmountUnit } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;

/**
 * Katalog kategorileri, ekrandaki sırayla (Ramazan, 2026-12-14; KARARLAR 66). Yalnız damladan verilen ürünler.
 * 'other' (Diğer ürünler) yalnız bayinin sınıflamadığı ürünler içindir; boşsa ekranda görünmez.
 * Eski 'single_nutrient' ve 'silicon' sunucuda 'npk'ya çevrilir (eski APK'lar için), burada yoktur.
 */
export const PRODUCT_CATEGORIES = [
  'npk',
  'micro',
  'calcium_boron',
  'humic',
  'biostimulant',
  'rooting',
  'growth_stopper',
  'fruit_set',
  'ph',
  'acid',
  'salinity',
  'microbial',
  'potassium',
  'phosphorus',
  'other',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
/** Eskiden ayrı olan, artık NPK ve saf gübrelerde gösterilen kategoriler (silisyum: Ramazan, 2026-12-14). */
const LEGACY_NPK: ReadonlySet<string> = new Set(['single_nutrient', 'silicon']);

export type Product = {
  id: string;
  dealerId: string | null;
  category: ProductCategory;
  displayName: string;
  formula: string | null;
  defaultUnit: AmountUnit;
  isActive: boolean;
  /** Bayinin kendi ürünü mü (merkezi değil). */
  own: boolean;
  /** Arama anahtarı (ad + formül + ikinci adlar, Türkçe karaktersiz). Ekranda gösterilmez. */
  searchText: string;
  /** Sponsor firmanın ürünü ise firma kimliği (KARARLAR 71); kategorisi 'sponsor'. */
  sponsorId?: string | null;
};
export type ProductInput = {
  category: ProductCategory;
  displayName: string;
  formula: string;
  defaultUnit: AmountUnit;
};
export type ProductResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: 'duplicate' | 'network' | 'not_allowed' | 'unknown' };

const COLUMNS =
  'id, dealer_id, category, display_name, formula, default_unit, is_active, search_text, sponsor_id';
type Row = {
  id: string;
  dealer_id: string | null;
  category: string;
  display_name: string;
  formula: string | null;
  default_unit: string;
  is_active: boolean;
  search_text?: string | null;
  sponsor_id?: string | null;
};
const toProduct = (r: Row): Product => ({
  id: r.id,
  dealerId: r.dealer_id,
  // Eski kategoriler ('single_nutrient', 'silicon') NPK ve saf gübrelerde gösterilir.
  category: (LEGACY_NPK.has(r.category) ? 'npk' : r.category) as ProductCategory,
  displayName: r.dealer_id ? r.display_name : productLabel(r.display_name),
  formula: r.formula,
  defaultUnit: r.default_unit as AmountUnit,
  isActive: r.is_active,
  own: r.dealer_id !== null,
  searchText: `${r.search_text ?? trFold(`${r.display_name} ${r.formula ?? ''}`) ?? ''} ${trFold(productLabel(r.display_name)) ?? ''}`,
  sponsorId: r.sponsor_id ?? null,
});

function failKey(error: { message?: string; code?: string } | null) {
  if (!error) return 'unknown' as const;
  if (error.code === '23505') return 'duplicate' as const;
  if (error.code === '42501') return 'not_allowed' as const;
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network' as const;
  return 'unknown' as const;
}

/** Kişisel sık kullanılanlar ayarı (KARARLAR 70): gün ve adet seçenekleri; varsayılan 30 gün, 3 gübre. */
export const FREQUENT_DAY_OPTIONS = [7, 15, 30, 60] as const;
export const FREQUENT_LIMIT_OPTIONS = [3, 5] as const;
export type FrequentSettings = { days: number; limit: number };

export async function getFrequentSettings(client: Client, userId: string): Promise<FrequentSettings> {
  const { data, error } = await client
    .from('profiles')
    .select('frequent_days, frequent_limit')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return { days: data?.frequent_days ?? 30, limit: data?.frequent_limit ?? 3 };
}

export async function setFrequentSettings(
  client: Client,
  userId: string,
  s: FrequentSettings,
): Promise<{ ok: true } | { ok: false; error: 'network' | 'unknown' }> {
  const { error } = await client
    .from('profiles')
    .update({ frequent_days: s.days, frequent_limit: s.limit })
    .eq('id', userId);
  if (!error) return { ok: true };
  return { ok: false, error: /network|fetch/i.test(error.message ?? '') ? 'network' : 'unknown' };
}

/**
 * Kişiye özel "Sık kullanılanlar" (KARARLAR 70): oturumdaki kişinin kendi yazdığı planlardaki en çok gübreler;
 * gün ve adet kişinin ayarından. Yeni başlayanda boş döner.
 */
export async function listMyFrequentProducts(client: Client, dealerId: string): Promise<Product[]> {
  const { data, error } = await client.rpc('my_frequent_products', { p_dealer_id: dealerId });
  if (error) throw error;
  return (data ?? []).map((r) => toProduct(r));
}

export type Sponsor = { id: string; name: string; isActive: boolean; sortOrder: number };

/** Katalogun üstündeki sponsor firmalar (KARARLAR 71): yalnız açık olanlar, sırayla. */
export async function listActiveSponsors(client: Client): Promise<Sponsor[]> {
  const { data, error } = await client
    .from('sponsors')
    .select('id, name, is_active, sort_order')
    .eq('is_active', true)
    .order('sort_order')
    .order('name');
  if (error) throw error;
  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    isActive: s.is_active,
    sortOrder: s.sort_order,
  }));
}

/** Sık kullanılanlarda en fazla kaç gübre (Ramazan, 2026-12-13: en fazla 3). */
export const FREQUENT_PRODUCT_LIMIT = 3;
/** Dönem: son kaç günde en çok yazılanlar. */
export const FREQUENT_PRODUCT_DAYS = 30;

/**
 * Gübre seçiminde "Sık kullanılanlar": bayinin son 30 günde en çok plan yazdığı gübreler (plan başına 1),
 * en çok yazılan önce. İptal edilen planlar ve pasif ürünler sayılmaz. Yetki RLS'te (security invoker).
 */
export async function listFrequentProducts(
  client: Client,
  dealerId: string,
  opts: { days?: number; limit?: number } = {},
): Promise<Product[]> {
  const { data, error } = await client.rpc('dealer_frequent_products', {
    p_dealer_id: dealerId,
    p_days: opts.days ?? FREQUENT_PRODUCT_DAYS,
    p_limit: opts.limit ?? FREQUENT_PRODUCT_LIMIT,
  });
  if (error) throw error;
  return (data ?? []).map((r) => toProduct(r));
}

/**
 * Katalog: merkezi + bayinin ürünleri; kategoriye ve aramaya göre. Sıra: kategori, sıra no, ad.
 * includeInactive: bayi "Ürünlerim"de kaldırdıklarını da görsün diye.
 */
export async function listProducts(
  client: Client,
  opts: { category?: ProductCategory; query?: string; includeInactive?: boolean } = {},
): Promise<Product[]> {
  let q = client.from('products').select(COLUMNS);
  if (opts.category) q = q.eq('category', opts.category);
  if (!opts.includeInactive) q = q.eq('is_active', true);
  const folded = trFold(opts.query ?? '');
  if (folded) q = q.like('search_text', `%${folded.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const { data, error } = await q.order('sort_order').order('display_name').limit(500);
  if (error) throw error;
  // Kategori sırası alfabetik değil, katalogdaki sıra (NPK, tek besinli, mikro, biyostimülan, diğer).
  const rank = (c: string) => PRODUCT_CATEGORIES.indexOf(c as ProductCategory);
  return (data ?? []).map(toProduct).sort((a, b) => rank(a.category) - rank(b.category));
}

export type CatalogGroup = { category: ProductCategory; items: Product[] };

/**
 * Katalog ekranı (KARARLAR 66): ürünleri kategori sırasıyla gruplar ve tüm katalogda arar.
 * Arama Türkçe karaktersizdir; her kelime ürünün adı/formülü/ikinci adları ya da kategori adında geçmelidir.
 * "20" → formülünde 20 geçen NPK'lar; "durdurucu" → Durdurucu kategorisinin bütün ürünleri.
 * Boş kategori döndürülmez.
 */
export function groupCatalog(
  products: readonly Product[],
  query: string,
  categoryLabel: (c: ProductCategory) => string,
): CatalogGroup[] {
  const words = (trFold(query) ?? '').split(' ').filter(Boolean);
  const groups: CatalogGroup[] = [];
  for (const category of PRODUCT_CATEGORIES) {
    const label = trFold(categoryLabel(category)) ?? '';
    const items = products.filter(
      (p) => p.category === category && words.every((w) => p.searchText.includes(w) || label.includes(w)),
    );
    if (items.length) groups.push({ category, items });
  }
  return groups;
}

/**
 * Tek ürünlü kategoriler başlıksızdır (KARARLAR 77): 2+ ürünlüler açılır kategori olarak kalır, tek ürünlülerin
 * ürünleri onların altında alfabetik düz satır olur. Sayıya göre çalışır: ikinci ürün eklenince kategori geri gelir.
 */
export function splitSingles(groups: readonly CatalogGroup[]): {
  groups: CatalogGroup[];
  singles: Product[];
} {
  return {
    groups: groups.filter((g) => g.items.length > 1),
    singles: groups
      .filter((g) => g.items.length === 1)
      .flatMap((g) => g.items)
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'tr')),
  };
}

const clean = (i: ProductInput) => ({
  category: i.category,
  display_name: i.displayName.trim().replace(/\s+/g, ' '),
  formula: i.formula.trim() || null,
  default_unit: i.defaultUnit,
});

export async function createDealerProduct(
  client: Client,
  dealerId: string,
  input: ProductInput,
): Promise<ProductResult<{ product: Product }>> {
  try {
    const { data, error } = await client
      .from('products')
      .insert({ dealer_id: dealerId, ...clean(input), sort_order: 1000 })
      .select(COLUMNS)
      .single();
    return error || !data ? { ok: false, error: failKey(error) } : { ok: true, product: toProduct(data) };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

export async function updateDealerProduct(
  client: Client,
  id: string,
  patch: Partial<ProductInput> & { isActive?: boolean },
): Promise<ProductResult> {
  try {
    const row: Database['public']['Tables']['products']['Update'] = {};
    if (patch.category) row.category = patch.category;
    if (patch.displayName !== undefined) row.display_name = patch.displayName.trim().replace(/\s+/g, ' ');
    if (patch.formula !== undefined) row.formula = patch.formula.trim() || null;
    if (patch.defaultUnit) row.default_unit = patch.defaultUnit;
    if (patch.isActive !== undefined) row.is_active = patch.isActive;
    const { data, error } = await client
      .from('products')
      .update(row)
      .eq('id', id)
      .not('dealer_id', 'is', null)
      .select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}
