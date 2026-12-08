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
};

/** Çiftçi: bağlı olduğu bayiler (Profil). */
export async function listMyDealers(client: Client): Promise<LinkedDealer[]> {
  const { data: session } = await client.auth.getSession();
  const uid = session.session?.user.id;
  if (!uid) return [];
  const { data, error } = await client
    .from('farmer_links')
    .select('dealer_id, linked_at, farmers(full_name, dealers(name))')
    .eq('user_id', uid)
    .order('linked_at');
  if (error) throw error;
  return (data ?? []).map((r) => ({
    dealerId: r.dealer_id,
    linkedAt: r.linked_at,
    dealerName: r.farmers?.dealers?.name ?? null,
    farmerName: r.farmers?.full_name ?? null,
  }));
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

export type DealerMessageError =
  'not_allowed' | 'empty' | 'too_long' | 'not_linked' | 'too_many' | 'network' | 'unknown';

/** Bayi → çiftçi kısa push mesajı (Faz 13). Kural ve sınırlar sunucuda (send_dealer_message). */
export async function sendDealerMessage(
  client: Client,
  farmerId: string,
  text: string,
): Promise<{ ok: true; recipients: number } | { ok: false; error: DealerMessageError }> {
  try {
    const { data, error } = await client.rpc('send_dealer_message', { p_farmer_id: farmerId, p_text: text });
    if (!error) return { ok: true, recipients: data ?? 0 };
    const known = ['not_allowed', 'empty', 'too_long', 'not_linked', 'too_many'] as const;
    const key = known.find((k) => k === error.message);
    if (key) return { ok: false, error: key };
    if (error.code === '42501') return { ok: false, error: 'not_allowed' };
    return { ok: false, error: /fetch|network/i.test(error.message) ? 'network' : 'unknown' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export type DealerMessage = {
  id: string;
  dealerName: string;
  text: string;
  createdAt: string;
  readAt: string | null;
};

/** Çiftçi: bayilerinden gelen mesajlar (en yeni önce). */
export async function listMyMessages(client: Client, limit = 100): Promise<DealerMessage[]> {
  const { data, error } = await client
    .from('notifications')
    .select('id, title, body, created_at, read_at')
    .eq('kind', 'dealer_message')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    dealerName: r.title,
    text: r.body,
    createdAt: r.created_at,
    readAt: r.read_at,
  }));
}

/** Çiftçi: mesajları okundu işaretle. */
export async function markMessagesRead(client: Client, ids: string[]) {
  if (ids.length === 0) return;
  await client
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .in('id', ids)
    .is('read_at', null);
}
