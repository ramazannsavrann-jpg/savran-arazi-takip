// Edge Function: abonelik (build 10, KARARLAR 90). Üç giriş:
//   POST /abonelik         uygulama: { action: 'sync', store, id, dealerId } ya da { action: 'refresh', dealerId }
//                          Oturum gerekir (Authorization: Bearer <kullanıcı jetonu>); sahip olma koşulu veritabanında.
//   POST /abonelik/apple   App Store Server Notifications V2 (App Store Connect'e yazılan adres)
//   POST /abonelik/google  Google Play gerçek zamanlı bildirimi (Pub/Sub push)
// Sırlar yalnız Supabase'de: APPLE_IAP_KEY (.p8 metni), GOOGLE_PLAY_SERVICE_ACCOUNT (JSON).
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  acknowledgeGoogle,
  appleNotificationId,
  appleState,
  asUuid,
  googleNotificationId,
  googleState,
  StoreError,
  type AppleConfig,
  type GoogleConfig,
  type Store,
  type StoreState,
} from './core.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
// Kimlikler sır değildir (issuer eas.json'da da var); sır yalnız APPLE_IAP_KEY (.p8).
const APPLE_ISSUER_ID = '8f7b6cc1-4ad9-418f-870f-319b222a3070';
const APPLE_KEY_ID = '98VHP33ZG8';
function appleConfig(): AppleConfig | null {
  const privateKey = env('APPLE_IAP_KEY');
  return privateKey ? { issuerId: APPLE_ISSUER_ID, keyId: APPLE_KEY_ID, privateKey } : null;
}
function googleConfig(): GoogleConfig | null {
  const raw = env('GOOGLE_PLAY_SERVICE_ACCOUNT');
  if (!raw) return null;
  const j = JSON.parse(raw) as { client_email: string; private_key: string };
  return { clientEmail: j.client_email, privateKey: j.private_key };
}
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
});

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

const lookup = (store: Store, id: string): Promise<StoreState> =>
  store === 'apple'
    ? appleState(appleConfig(), id, Date.now(), fetch)
    : googleState(googleConfig(), id, Date.now(), fetch);

type Applied = { ok: boolean; error?: string; active?: boolean };
async function apply(s: StoreState, user: string | null, dealer: string | null): Promise<Applied> {
  const { data, error } = await db.rpc('apply_store_subscription', {
    p_store: s.store,
    p_original_id: s.originalId,
    p_transaction_id: s.transactionId,
    p_product_id: s.productId,
    p_kind: s.kind,
    p_starts_at: new Date(s.startsAt).toISOString(),
    p_expires_at: new Date(s.expiresAt).toISOString(),
    p_auto_renew: s.autoRenew,
    p_revoked: s.revoked,
    p_sandbox: s.sandbox,
    p_dealer_hint: s.dealerHint,
    p_user: user,
    p_dealer: dealer,
  });
  if (error) throw error;
  const r = data as Applied;
  if (r.ok && s.needsAcknowledge) {
    const ok = await acknowledgeGoogle(googleConfig()!, s, Date.now(), fetch).catch(() => false);
    if (!ok) console.error('google onayı gönderilemedi');
  }
  return r;
}

async function fromApp(req: Request): Promise<Response> {
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '');
  const { data: auth } = await db.auth.getUser(jwt);
  const user = auth.user?.id;
  if (!user) return json({ ok: false, error: 'not_signed_in' }, 401);
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    store?: string;
    id?: string;
    dealerId?: string;
  };
  const dealer = asUuid(body.dealerId);
  if (!dealer) return json({ ok: false, error: 'invalid' }, 400);

  if (body.action === 'refresh') {
    const { data, error } = await db.rpc('claim_store_refresh', { p_user: user, p_dealer: dealer });
    if (error) throw error;
    for (const row of (data ?? []) as { store: Store; original_id: string }[]) {
      try {
        await apply(await lookup(row.store, row.original_id), null, null);
      } catch (e) {
        console.error('yenileme', e instanceof StoreError ? e.message : 'hata');
      }
    }
    return json({ ok: true });
  }
  if ((body.store !== 'apple' && body.store !== 'google') || typeof body.id !== 'string') {
    return json({ ok: false, error: 'invalid' }, 400);
  }
  return json(await apply(await lookup(body.store, body.id), user, dealer));
}

/** Bildirim: 200 = işlendi ya da bizi ilgilendirmiyor; 503 = mağaza daha sonra yeniden göndersin. */
async function fromStore(store: Store, req: Request): Promise<Response> {
  const body: unknown = await req.json().catch(() => null);
  const google = store === 'google' ? googleNotificationId(body) : null;
  const id = store === 'apple' ? appleNotificationId(body) : google?.token;
  if (!id) return json({ ok: true });
  const state = await lookup(store, id);
  // Google iade edilen dönemi ayrı alanla bildirmez; bitişi geçmişse o dönem iptal sayılır.
  if (google?.voided && state.expiresAt <= Date.now()) state.revoked = true;
  return json(await apply(state, null, null));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const store = path.endsWith('/apple') ? 'apple' : path.endsWith('/google') ? 'google' : null;
  try {
    return store ? await fromStore(store, req) : await fromApp(req);
  } catch (e) {
    if (e instanceof StoreError) {
      console.error(e.message);
      // Bulunamayan abonelik için mağaza bildirimi yinelenmesin.
      if (store)
        return json(
          { ok: false, error: e.code },
          e.code === 'not_found' || e.code === 'not_active' ? 200 : 503,
        );
      return json({ ok: false, error: e.code });
    }
    console.error('beklenmeyen hata', (e as Error)?.message);
    return json({ ok: false, error: 'unknown' }, 500);
  }
});
