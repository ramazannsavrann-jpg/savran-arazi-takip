/**
 * Çiftçi kayıtları (bayi) — mobil ve web aynı fonksiyonları kullanır. RLS: yalnız kendi bayisi.
 */
import { isBadId } from './bad-id';
import { cleanPhone, farmerSearch, phoneKey } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;

export type Farmer = {
  id: string;
  fullName: string;
  phone: string;
  village: string | null;
  district: string | null;
  /** Yalnız listede dolu: çiftçi uygulamaya bağlı mı (bağlantı kodunu kullanmış). */
  linked?: boolean;
  /** Pasif çiftçi (ISTEKLER 31): listede/haritada yok, yeni plan yazılmaz. */
  inactive: boolean;
};
export type FarmerInput = {
  fullName: string;
  phone: string;
  village: string;
  district: string;
  country?: string;
};
export type FarmerResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: 'network' | 'not_allowed' | 'unknown' };

const COLUMNS = 'id, full_name, phone, village, district, inactive_at';
type Row = {
  id: string;
  full_name: string;
  phone: string;
  village: string | null;
  district: string | null;
  inactive_at: string | null;
};
const toFarmer = (r: Row): Farmer => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone,
  village: r.village,
  district: r.district,
  inactive: r.inactive_at !== null,
});

function failKey(error: { message?: string; code?: string } | null): 'network' | 'not_allowed' | 'unknown' {
  if (!error) return 'unknown';
  if (error.code === '42501') return 'not_allowed';
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network';
  return 'unknown';
}

export const FARMER_LIST_LIMIT = 200;

/**
 * Bayinin çiftçileri, ada göre; arama: ad (Türkçe karaktersiz) veya telefon.
 * Varsayılan yalnız aktif çiftçiler; inactive: true → "Pasif çiftçiler" (ISTEKLER 31).
 */
export async function listFarmers(
  client: Client,
  dealerId: string,
  query = '',
  { inactive = false }: { inactive?: boolean } = {},
): Promise<Farmer[]> {
  const search = farmerSearch(query);
  let q = client.from('farmers').select(`${COLUMNS}, farmer_links(farmer_id)`).eq('dealer_id', dealerId);
  q = inactive ? q.not('inactive_at', 'is', null) : q.is('inactive_at', null);
  if (search.kind === 'name') q = q.like('search_name', search.pattern);
  if (search.kind === 'phone') q = q.like('phone_key', search.pattern);
  const { data, error } = await q.order('search_name').limit(FARMER_LIST_LIMIT);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    ...toFarmer(r),
    linked: ((r as { farmer_links?: unknown[] | null }).farmer_links ?? []).length > 0,
  }));
}

/** Tek çiftçi. Yoksa null; internet/sunucu hatasında hata fırlatır (ekran "bulunamadı" demesin). */
export async function getFarmer(client: Client, id: string): Promise<Farmer | null> {
  const { data, error } = await client.from('farmers').select(COLUMNS).eq('id', id).maybeSingle();
  if (error && !isBadId(error)) throw error;
  return data ? toFarmer(data) : null;
}

/** Aynı bayide aynı telefonla kayıtlı çiftçiler (mükerrer uyarısı). */
export async function findFarmersByPhone(
  client: Client,
  dealerId: string,
  phone: string,
  exceptId?: string,
): Promise<Farmer[]> {
  const key = phoneKey(phone);
  if (!key) return [];
  let q = client.from('farmers').select(COLUMNS).eq('dealer_id', dealerId).eq('phone_key', key);
  if (exceptId) q = q.neq('id', exceptId);
  const { data } = await q.limit(5);
  return (data ?? []).map(toFarmer);
}

const clean = (input: FarmerInput) => ({
  full_name: input.fullName.trim().replace(/\s+/g, ' '),
  phone: cleanPhone(input.phone, input.country),
  village: input.village.trim() || null,
  district: input.district.trim() || null,
});

export async function createFarmer(
  client: Client,
  dealerId: string,
  input: FarmerInput,
): Promise<FarmerResult<{ farmer: Farmer }>> {
  try {
    const { data, error } = await client
      .from('farmers')
      .insert({ dealer_id: dealerId, ...clean(input) })
      .select(COLUMNS)
      .single();
    return error || !data ? { ok: false, error: failKey(error) } : { ok: true, farmer: toFarmer(data) };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

export async function updateFarmer(client: Client, id: string, input: FarmerInput): Promise<FarmerResult> {
  try {
    const { data, error } = await client.from('farmers').update(clean(input)).eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

/** "Pasife al" / "Aktif yap" (ISTEKLER 31). Pasife alma zamanını sunucu yazar; eski plan ve ziyaretler durur. */
export async function setFarmerActive(client: Client, id: string, active: boolean): Promise<FarmerResult> {
  try {
    const { data, error } = await client
      .from('farmers')
      .update({ inactive_at: active ? null : new Date().toISOString() })
      .eq('id', id)
      .select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}
