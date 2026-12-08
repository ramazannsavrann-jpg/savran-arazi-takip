import { describe, expect, it } from 'vitest';
import {
  dispatch,
  expoSender,
  MAX_ATTEMPTS,
  type DispatchStore,
  type ExpoMessage,
  type PendingNotification,
} from './core';

function memoryStore(pending: PendingNotification[], tokens: { userId: string; token: string }[]) {
  const log = {
    sent: [] as [string, string | null][],
    failed: [] as [string, number, string][],
    disabled: [] as string[],
  };
  const store: DispatchStore = {
    pending: async () => pending,
    tokens: async (ids) => tokens.filter((t) => ids.includes(t.userId)),
    markSent: async (id, note) => void log.sent.push([id, note]),
    markFailed: async (id, a, e) => void log.failed.push([id, a, e]),
    disableTokens: async (t) => void log.disabled.push(...t),
  };
  return { store, log };
}
const n = (id: string, userId: string, attempts = 0): PendingNotification => ({
  id,
  userId,
  title: 'A Tarım',
  body: 'Yeni gübreleme planlamanız hazır. Domates Serası',
  planId: `plan-${id}`,
  attempts,
});

describe('push gönderimi', () => {
  it('her cihaza bayi adıyla gönderir; dokununca açılacak plan verisi eklenir', async () => {
    const { store, log } = memoryStore(
      [n('1', 'u1')],
      [
        { userId: 'u1', token: 'ExponentPushToken[a]' },
        { userId: 'u1', token: 'ExponentPushToken[b]' },
      ],
    );
    const seen: ExpoMessage[] = [];
    const r = await dispatch(store, async (m) => {
      seen.push(...m);
      return m.map(() => ({ status: 'ok' as const }));
    });
    expect(r).toEqual({ sent: 1, failed: 0, noDevice: 0, disabledTokens: 0 });
    expect(seen.map((m) => m.to)).toEqual(['ExponentPushToken[a]', 'ExponentPushToken[b]']);
    expect(seen[0]).toMatchObject({ title: 'A Tarım', data: { planId: 'plan-1', notificationId: '1' } });
    expect(log.sent).toEqual([['1', null]]);
  });

  it('cihazı olmayan kullanıcı: gönderilmez, kapatılır', async () => {
    const { store, log } = memoryStore([n('1', 'u1')], []);
    const r = await dispatch(store, async () => {
      throw new Error('çağrılmamalı');
    });
    expect(r.noDevice).toBe(1);
    expect(log.sent).toEqual([['1', 'no_device']]);
  });

  it('kaldırılmış uygulama (DeviceNotRegistered): cihaz kapatılır, bir cihaza ulaştıysa gönderildi sayılır', async () => {
    const { store, log } = memoryStore(
      [n('1', 'u1')],
      [
        { userId: 'u1', token: 'ExponentPushToken[eski]' },
        { userId: 'u1', token: 'ExponentPushToken[yeni]' },
      ],
    );
    const r = await dispatch(store, async () => [
      { status: 'error', message: 'not registered', details: { error: 'DeviceNotRegistered' } },
      { status: 'ok' },
    ]);
    expect(r).toEqual({ sent: 1, failed: 0, noDevice: 0, disabledTokens: 1 });
    expect(log.disabled).toEqual(['ExponentPushToken[eski]']);
  });

  it('Expo erişilemezse yeniden denenmek üzere bırakılır; deneme sınırı aşılınca alınmaz', async () => {
    const { store, log } = memoryStore(
      [n('1', 'u1', 2), n('2', 'u2', MAX_ATTEMPTS)],
      [
        { userId: 'u1', token: 'ExponentPushToken[a]' },
        { userId: 'u2', token: 'ExponentPushToken[b]' },
      ],
    );
    const r = await dispatch(store, async () => {
      throw new Error('expo_http_503');
    });
    expect(r.failed).toBe(1);
    expect(log.failed).toEqual([['1', 3, 'expo_http_503']]);
    expect(log.sent).toEqual([]);
  });

  it('Expo isteği: 100 mesajlık parçalar, JSON, isteğe bağlı erişim anahtarı', async () => {
    const calls: { body: ExpoMessage[]; auth: string | null }[] = [];
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as ExpoMessage[];
      calls.push({ body, auth: (init.headers as Record<string, string>).authorization ?? null });
      return new Response(JSON.stringify({ data: body.map(() => ({ status: 'ok' })) }), { status: 200 });
    }) as unknown as typeof fetch;
    const pending = Array.from({ length: 150 }, (_, i) => n(String(i), `u${i}`));
    const tokens = pending.map((p) => ({ userId: p.userId, token: `ExponentPushToken[${p.id}]` }));
    const { store } = memoryStore(pending, tokens);
    const r = await dispatch(store, expoSender(fakeFetch, 'gizli'));
    expect(r.sent).toBe(150);
    expect(calls.map((c) => c.body.length)).toEqual([100, 50]);
    expect(calls[0]!.auth).toBe('Bearer gizli');
  });

  it('Expo hatalı cevap verirse (eksik sonuç) gönderildi sayılmaz', async () => {
    const fakeFetch = (async () =>
      new Response(JSON.stringify({ data: [] }), { status: 200 })) as unknown as typeof fetch;
    const { store, log } = memoryStore([n('1', 'u1')], [{ userId: 'u1', token: 'ExponentPushToken[a]' }]);
    await dispatch(store, expoSender(fakeFetch));
    expect(log.failed).toEqual([['1', 1, 'expo_bad_response']]);
  });
});
