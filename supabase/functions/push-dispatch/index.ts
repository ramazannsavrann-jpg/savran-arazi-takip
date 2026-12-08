// Edge Function: push-dispatch (Faz 11). Veritabanı tetikleyicisi (pg_net) yeni bildirim kaydında çağırır.
// Yetki: x-dispatch-secret başlığı Vault'taki 'push_dispatch_secret' ile karşılaştırılır (yalnız service_role).
// JWT doğrulaması kapalı; doğru sır olmadan 401.
// service_role anahtarı yalnız burada (sunucu) kullanılır; mobil uygulamada asla bulunmaz.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { dispatch, expoSender, MAX_ATTEMPTS, type DispatchStore } from './core.ts';

const EXPO_ACCESS_TOKEN = Deno.env.get('EXPO_ACCESS_TOKEN') ?? undefined;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method_not_allowed', { status: 405 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data: allowed } = await db.rpc('check_push_dispatch_secret', {
    p_secret: req.headers.get('x-dispatch-secret') ?? '',
  });
  if (allowed !== true) return new Response('unauthorized', { status: 401 });

  const store: DispatchStore = {
    async pending(limit) {
      // Tekrar gönderim engeli: kayıtlar kilitlenerek üstlenilir; aynı anda gelen ikinci çağrı aynı kaydı almaz.
      const { data, error } = await db.rpc('claim_push_notifications', {
        p_limit: limit,
        p_max_attempts: MAX_ATTEMPTS,
      });
      if (error) throw error;
      return (data ?? []).map(
        (r: {
          id: string;
          user_id: string;
          title: string;
          body: string;
          plan_id: string | null;
          attempts: number;
        }) => ({
          id: r.id,
          userId: r.user_id,
          title: r.title,
          body: r.body,
          planId: r.plan_id,
          attempts: r.attempts,
        }),
      );
    },
    async tokens(userIds) {
      const { data, error } = await db
        .from('push_tokens')
        .select('user_id, token')
        .in('user_id', userIds)
        .is('disabled_at', null);
      if (error) throw error;
      return (data ?? []).map((r) => ({ userId: r.user_id, token: r.token }));
    },
    async markSent(id, note) {
      await db
        .from('notifications')
        .update({ sent_at: new Date().toISOString(), last_error: note, claimed_until: null })
        .eq('id', id);
    },
    async markFailed(id, attempts, error) {
      await db
        .from('notifications')
        .update({ attempts, last_error: error, claimed_until: null })
        .eq('id', id);
    },
    async disableTokens(tokens) {
      await db.from('push_tokens').update({ disabled_at: new Date().toISOString() }).in('token', tokens);
    },
  };

  try {
    const result = await dispatch(store, expoSender(fetch, EXPO_ACCESS_TOKEN));
    return Response.json(result);
  } catch (e) {
    console.error('push-dispatch', e);
    return new Response('error', { status: 500 });
  }
});
