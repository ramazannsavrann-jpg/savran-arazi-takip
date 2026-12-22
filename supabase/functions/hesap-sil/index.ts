// Edge Function: hesap-sil (build 10, KARARLAR 111). POST { code, confirmName? }, oturum gerekir.
// Sıra: Apple kodu jetona çevrilir → hesap, kişinin kendi oturumuyla delete_my_account ile silinir → jeton iptal edilir.
// Apple adımı olmazsa hesap yine silinir ve appleRevoked: false döner. Sır yalnız Supabase'de: APPLE_SIGNIN_KEY (.p8).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { appleRefreshToken, appleSubject, revokeApple, userHeaders, type AppleSignInConfig } from './core.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
// Kimlikler sır değildir; sır yalnız APPLE_SIGNIN_KEY.
const TEAM_ID = '6V4TJ97D8Q';
const KEY_ID = 'HC3S6L299Y';
function config(): AppleSignInConfig | null {
  const privateKey = env('APPLE_SIGNIN_KEY');
  return privateKey ? { teamId: TEAM_ID, keyId: KEY_ID, privateKey } : null;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-time-zone',
  'access-control-allow-methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

async function handle(req: Request): Promise<Response> {
  const authorization = req.headers.get('authorization') ?? '';
  // Kişinin kendi yetkisiyle çalışır; service_role kullanılmaz.
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    auth: { persistSession: false },
    global: { headers: userHeaders(authorization) },
  });
  const { data: auth } = await db.auth.getUser(authorization.replace(/^Bearer /i, ''));
  if (!auth.user) return json({ ok: false, error: 'not_signed_in' }, 401);
  const body = (await req.json().catch(() => ({}))) as { code?: unknown; confirmName?: unknown };

  const cfg = config();
  const subject = appleSubject(auth.user.identities);
  let token: string | null = null;
  if (cfg && subject && typeof body.code === 'string' && body.code) {
    token = await appleRefreshToken(cfg, body.code, subject, Date.now(), fetch).catch(() => null);
  }
  if (!token) console.error('apple jetonu alınamadı', cfg ? '' : '(anahtar yok)');

  const { error } = await db.rpc(
    'delete_my_account',
    typeof body.confirmName === 'string' ? { p_confirm_name: body.confirmName } : {},
  );
  if (error) {
    const known = error.message === 'confirm_name_mismatch' || error.message === 'admin_cannot_delete';
    return json({ ok: false, error: known ? error.message : 'unknown' });
  }
  const appleRevoked =
    !!cfg && !!token && (await revokeApple(cfg, token, Date.now(), fetch).catch(() => false));
  return json({ ok: true, appleRevoked });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  try {
    return await handle(req);
  } catch (e) {
    console.error('beklenmeyen hata', (e as Error)?.message);
    return json({ ok: false, error: 'unknown' }, 500);
  }
});
