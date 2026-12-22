/**
 * Abonelik (KARARLAR 47, 90). Ödemeyi mağaza alır, sunucu doğrular (Edge Function "abonelik"); yönetici de dönem tanımlayabilir.
 * Yazma yetkisi sunucuda (RLS: private.my_active_dealer_ids) denetlenir; buradaki durum yalnız ekrandaki uyarı içindir.
 */
import type { SubscriptionKind, SubscriptionStatus } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;

type StatusJson = {
  enforced?: boolean;
  today?: string;
  active?: boolean;
  kind?: SubscriptionKind | null;
  ends_on?: string | null;
  last_ends_on?: string | null;
  next_starts_on?: string | null;
  trial?: boolean;
  trial_ends_on?: string | null;
  store?: { store?: string; auto_renew?: boolean } | null;
};

/** Bayi üyesi (sahip + çalışan) için abonelik durumu. Hata olursa null (uyarı gösterilmez; yetki yine sunucuda). */
export async function getDealerSubscription(
  client: Client,
  dealerId: string,
): Promise<SubscriptionStatus | null> {
  const { data, error } = await client.rpc('my_dealer_subscription', { p_dealer_id: dealerId });
  if (error || !data) return null;
  const j = data as StatusJson;
  return {
    enforced: j.enforced === true,
    today: j.today ?? '',
    active: j.active === true,
    kind: j.kind ?? null,
    endsOn: j.ends_on ?? null,
    lastEndsOn: j.last_ends_on ?? null,
    nextStartsOn: j.next_starts_on ?? null,
    trial: j.trial === true,
    trialEndsOn: j.trial_ends_on ?? null,
    store:
      j.store?.store === 'apple' || j.store?.store === 'google'
        ? { store: j.store.store, autoRenew: j.store.auto_renew === true }
        : null,
  };
}

export type StoreSyncError =
  | 'not_allowed'
  | 'other_dealer'
  | 'not_found'
  | 'not_active'
  | 'store_unavailable'
  | 'not_configured'
  | 'network'
  | 'unknown';
export type StoreSyncResult = { ok: true; active: boolean } | { ok: false; error: StoreSyncError };
const SYNC_ERRORS: readonly string[] = [
  'not_allowed',
  'other_dealer',
  'not_found',
  'not_active',
  'store_unavailable',
  'not_configured',
];

/** Mağazada yapılan satın almayı sunucuya doğrulatıp bayiye işletir. id: Apple işlem no / Google satın alma jetonu. */
export async function syncStorePurchase(
  client: Client,
  input: { store: 'apple' | 'google'; id: string; dealerId: string },
): Promise<StoreSyncResult> {
  const { data, error } = await client.functions
    .invoke<{ ok?: boolean; active?: boolean; error?: string }>('abonelik', {
      body: { action: 'sync', ...input },
    })
    .catch((e: unknown) => ({ data: null, error: e as Error }));
  if (error) return { ok: false, error: error.name === 'FunctionsHttpError' ? 'unknown' : 'network' };
  if (data?.ok) return { ok: true, active: data.active === true };
  const code = data?.error ?? '';
  return { ok: false, error: SYNC_ERRORS.includes(code) ? (code as StoreSyncError) : 'unknown' };
}

/** Bayinin mağaza aboneliğini mağazadan yeniden sorgulatır (yenileme bildirimi geciktiyse). Hata önemsiz. */
export async function refreshStoreSubscription(client: Client, dealerId: string): Promise<void> {
  await client.functions.invoke('abonelik', { body: { action: 'refresh', dealerId } }).catch(() => undefined);
}

export type SubscriptionPeriod = {
  id: string;
  dealerId: string;
  kind: SubscriptionKind;
  startsOn: string;
  endsOn: string;
  amountTry: number | null;
  note: string | null;
  createdAt: string;
};

/** Dönem geçmişi (yönetici: istenen bayi; sahip: kendi bayisi), yeniden eskiye. */
export async function listSubscriptionPeriods(
  client: Client,
  dealerId: string,
): Promise<SubscriptionPeriod[]> {
  const { data, error } = await client
    .from('dealer_subscriptions')
    .select('id, dealer_id, kind, starts_on, ends_on, amount_try, note, created_at')
    .eq('dealer_id', dealerId)
    .order('starts_on', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    dealerId: r.dealer_id,
    kind: r.kind as SubscriptionKind,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    amountTry: r.amount_try,
    note: r.note,
    createdAt: r.created_at,
  }));
}

export type AdminSubscriptionRow = {
  dealerId: string;
  kind: SubscriptionKind | null;
  endsOn: string | null;
  lastEndsOn: string | null;
  nextStartsOn: string | null;
};

/** Yönetici: bütün bayilerin güncel abonelik durumu. */
export async function adminSubscriptionOverview(client: Client): Promise<{
  enforced: boolean;
  today: string;
  rows: AdminSubscriptionRow[];
}> {
  const [rows, settings, today] = await Promise.all([
    client.rpc('admin_dealer_subscriptions'),
    client.from('app_settings').select('subscriptions_enforced').maybeSingle(),
    client.rpc('istanbul_today'),
  ]);
  if (rows.error) throw rows.error;
  if (settings.error) throw settings.error;
  if (today.error) throw today.error;
  return {
    enforced: settings.data?.subscriptions_enforced === true,
    today: today.data as string,
    rows: (rows.data ?? []).map((r) => ({
      dealerId: r.dealer_id,
      kind: (r.kind as SubscriptionKind | null) ?? null,
      endsOn: r.ends_on,
      lastEndsOn: r.last_ends_on,
      nextStartsOn: r.next_starts_on,
    })),
  };
}

export type SubscriptionResult =
  { ok: true } | { ok: false; error: 'not_allowed' | 'invalid' | 'network' | 'unknown' };

function failKey(error: { message?: string; code?: string } | null) {
  if (!error) return 'unknown' as const;
  if (error.code === '42501') return 'not_allowed' as const;
  if (error.code === '23514' || error.code === '22007' || error.code === '22008') return 'invalid' as const;
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network' as const;
  return 'unknown' as const;
}

export type SubscriptionInput = {
  dealerId: string;
  kind: SubscriptionKind;
  startsOn: string;
  endsOn: string;
  amountTry: number | null;
  note: string | null;
};

/** Yönetici: bayiye dönem ekler (erişim kaydına yazılır). */
export async function addSubscriptionPeriod(
  client: Client,
  input: SubscriptionInput,
): Promise<SubscriptionResult> {
  try {
    const { error } = await client.from('dealer_subscriptions').insert({
      dealer_id: input.dealerId,
      kind: input.kind,
      starts_on: input.startsOn,
      ends_on: input.endsOn,
      amount_try: input.kind === 'free' ? null : input.amountTry,
      note: input.note?.trim() || null,
    });
    return error ? { ok: false, error: failKey(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

/** Yönetici: yanlış girilen dönemi siler (erişim kaydına yazılır). */
export async function deleteSubscriptionPeriod(client: Client, id: string): Promise<SubscriptionResult> {
  try {
    const { data, error } = await client.from('dealer_subscriptions').delete().eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

/** Yönetici: abonelik kontrolünü açar/kapatır (erişim kaydına yazılır). */
export async function setSubscriptionsEnforced(
  client: Client,
  enforced: boolean,
): Promise<SubscriptionResult> {
  try {
    const { data, error } = await client
      .from('app_settings')
      .update({ subscriptions_enforced: enforced })
      .eq('id', true)
      .select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}
