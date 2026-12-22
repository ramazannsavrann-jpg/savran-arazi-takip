/**
 * Çiftçi bağlantı kodu (Faz 10). Kod üretme ve kullanma sunucudaki fonksiyonlarla (security definer);
 * istemci link_codes / farmer_links tablolarına yazamaz.
 */
import type { LinkCodeError } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;

function errorKey(error: { message?: string; code?: string } | null): LinkCodeError {
  if (!error) return 'unknown';
  if (error.code === '42501' || error.message === 'not_allowed') return 'not_allowed';
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network';
  return 'unknown';
}

/** Bayi: çiftçi için kod üret. Kodun açık hâli yalnız bu cevapta gelir. */
export async function createLinkCode(
  client: Client,
  farmerId: string,
): Promise<{ ok: true; code: string; expiresAt: string } | { ok: false; error: LinkCodeError }> {
  try {
    const { data, error } = await client.rpc('create_link_code', { p_farmer_id: farmerId });
    if (error) return { ok: false, error: errorKey(error) };
    const d = data as { code: string; expires_at: string };
    return { ok: true, code: d.code, expiresAt: d.expires_at };
  } catch (e) {
    return { ok: false, error: errorKey(e as { message?: string }) };
  }
}

/** Çiftçi: kodu kullanıp hesabını bayiye bağla. */
export async function redeemLinkCode(
  client: Client,
  code: string,
): Promise<{ ok: true; dealerName: string | null; already: boolean } | { ok: false; error: LinkCodeError }> {
  try {
    const { data, error } = await client.rpc('redeem_link_code', { p_code: code });
    if (error) return { ok: false, error: errorKey(error) };
    const d = data as { ok: boolean; error?: LinkCodeError; dealer_name?: string | null; already?: boolean };
    if (!d.ok) return { ok: false, error: d.error ?? 'unknown' };
    return { ok: true, dealerName: d.dealer_name ?? null, already: !!d.already };
  } catch (e) {
    return { ok: false, error: errorKey(e as { message?: string }) };
  }
}

export type LinkedDealer = {
  dealerId: string;
  dealerName: string | null;
  farmerName: string | null;
  linkedAt: string;
  country: string | null;
};

/** Çiftçi: bağlı olduğu bayiler (Profil). */
export async function listMyDealers(client: Client): Promise<LinkedDealer[]> {
  const { data: session } = await client.auth.getSession();
  const uid = session.session?.user.id;
  if (!uid) return [];
  const { data, error } = await client
    .from('farmer_links')
    .select('dealer_id, linked_at, farmers(full_name, dealers(name, country))')
    .eq('user_id', uid)
    .order('linked_at');
  if (error) throw error;
  return (data ?? []).map((r) => ({
    dealerId: r.dealer_id,
    linkedAt: r.linked_at,
    dealerName: r.farmers?.dealers?.name ?? null,
    country: r.farmers?.dealers?.country ?? null,
    farmerName: r.farmers?.full_name ?? null,
  }));
}

/** Realtime "in" filtresinin kabul ettiği en çok değer. */
export const REALTIME_IN_LIMIT = 100;

/**
 * Realtime aboneliği için "sütun=in.(a,b)" filtresi. Liste boşsa ya da sınırı aşıyorsa undefined
 * (çağıran filtresiz dinler ya da hiç abone olmaz).
 */
export function realtimeInFilter(column: string, ids: readonly string[]): string | undefined {
  const unique = [...new Set(ids)].sort();
  if (unique.length === 0 || unique.length > REALTIME_IN_LIMIT) return undefined;
  return `${column}=in.(${unique.join(',')})`;
}

export type MyFarmerLinkIds = { farmerIds: string[]; dealerIds: string[] };

/**
 * Çiftçi: bu hesabın bağlı olduğu çiftçi kayıtları ve bayileri. Planlarım ekranının anlık yenileme
 * aboneliğini yalnız bunlarla sınırlamak için (yük testi 2026-12-18: filtresiz abonelikte Supabase
 * her plan değişikliğini açık her çiftçi için ayrıca RLS ile denetliyordu).
 */
export async function listMyFarmerLinkIds(client: Client): Promise<MyFarmerLinkIds> {
  const { data: session } = await client.auth.getSession();
  const uid = session.session?.user.id;
  if (!uid) return { farmerIds: [], dealerIds: [] };
  const { data, error } = await client.from('farmer_links').select('farmer_id, dealer_id').eq('user_id', uid);
  if (error) throw error;
  const rows = data ?? [];
  return {
    farmerIds: [...new Set(rows.map((r) => r.farmer_id))].sort(),
    dealerIds: [...new Set(rows.map((r) => r.dealer_id))].sort(),
  };
}

/** Bayi: çiftçi kaydı uygulamaya bağlı mı (bağlanma zamanı)? */
export async function getFarmerLink(client: Client, farmerId: string): Promise<{ linkedAt: string } | null> {
  const { data, error } = await client
    .from('farmer_links')
    .select('linked_at')
    .eq('farmer_id', farmerId)
    .maybeSingle();
  if (error) throw error;
  return data ? { linkedAt: data.linked_at } : null;
}

/** Push cihaz kaydı (Faz 11): Expo token bu hesaba yazılır; başka hesaptaysa bu hesaba geçer. */
export async function registerPushToken(client: Client, token: string, platform: 'android' | 'ios') {
  const { error } = await client.rpc('register_push_token', { p_token: token, p_platform: platform });
  if (error) throw error;
}

/** Çıkışta bu cihazın bildirimleri kapatılır. */
export async function unregisterPushToken(client: Client, token: string) {
  const { error } = await client.rpc('unregister_push_token', { p_token: token });
  if (error) throw error;
}
