/**
 * Gübre kataloğu: merkezi ürünler (herkes) + bayinin kendi ürünleri (yalnız o bayi). RLS sunucuda.
 */
import { trFold, type AmountUnit } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;

export const PRODUCT_CATEGORIES = ['npk', 'single_nutrient', 'micro', 'biostimulant', 'other'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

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
};
export type ProductInput = {
  category: ProductCategory;
  displayName: string;
  formula: string;
  defaultUnit: AmountUnit;
};
export type ProductResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: 'duplicate' | 'network' | 'not_allowed' | 'unknown' };

const COLUMNS = 'id, dealer_id, category, display_name, formula, default_unit, is_active';
type Row = {
  id: string;
  dealer_id: string | null;
  category: string;
  display_name: string;
  formula: string | null;
  default_unit: string;
  is_active: boolean;
};
const toProduct = (r: Row): Product => ({
  id: r.id,
  dealerId: r.dealer_id,
  category: r.category as ProductCategory,
  displayName: r.display_name,
  formula: r.formula,
  defaultUnit: r.default_unit as AmountUnit,
  isActive: r.is_active,
  own: r.dealer_id !== null,
});

function failKey(error: { message?: string; code?: string } | null) {
  if (!error) return 'unknown' as const;
  if (error.code === '23505') return 'duplicate' as const;
  if (error.code === '42501') return 'not_allowed' as const;
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network' as const;
  return 'unknown' as const;
}

/** Sık kullanılanlarda en fazla kaç gübre (Ramazan, 2026-12-13: tek satır, yana kaydırılır). */
export const FREQUENT_PRODUCT_LIMIT = 8;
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
