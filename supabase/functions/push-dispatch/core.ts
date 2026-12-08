/**
 * Push gönderim çekirdeği (Faz 11). Saf TypeScript: Edge Function (Deno) ve Node testleri aynı kodu kullanır.
 * Bekleyen bildirimleri alıcının açık cihazlarına Expo Push ile gönderir; geçersiz cihazları kapatır.
 * Kural (ne zaman bildirim oluşur) veritabanındadır (KARARLAR 34); burası yalnız teslim eder.
 */

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
export const MAX_ATTEMPTS = 5;
const BATCH = 100; // Expo: istek başına en fazla 100 mesaj

export type PendingNotification = {
  id: string;
  userId: string;
  title: string;
  body: string;
  planId: string | null;
  attempts: number;
};
export type DeviceToken = { userId: string; token: string };

export interface DispatchStore {
  pending(limit: number): Promise<PendingNotification[]>;
  tokens(userIds: string[]): Promise<DeviceToken[]>;
  markSent(id: string, note: string | null): Promise<void>;
  markFailed(id: string, attempts: number, error: string): Promise<void>;
  disableTokens(tokens: string[]): Promise<void>;
}

export type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  sound: 'default';
  priority: 'high';
  channelId: 'default';
  data: { planId: string | null; notificationId: string };
};
type ExpoTicket =
  { status: 'ok'; id?: string } | { status: 'error'; message?: string; details?: { error?: string } };
export type ExpoSend = (messages: ExpoMessage[]) => Promise<ExpoTicket[]>;

export type DispatchResult = { sent: number; failed: number; noDevice: number; disabledTokens: number };

export function expoSender(fetchFn: typeof fetch, accessToken?: string, url = EXPO_PUSH_URL): ExpoSend {
  return async (messages) => {
    const res = await fetchFn(url, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(messages),
    });
    if (!res.ok) throw new Error(`expo_http_${res.status}`);
    const json = (await res.json()) as { data?: ExpoTicket[] };
    if (!Array.isArray(json.data) || json.data.length !== messages.length)
      throw new Error('expo_bad_response');
    return json.data;
  };
}

export async function dispatch(store: DispatchStore, send: ExpoSend): Promise<DispatchResult> {
  const result: DispatchResult = { sent: 0, failed: 0, noDevice: 0, disabledTokens: 0 };
  const pending = (await store.pending(BATCH)).filter((n) => n.attempts < MAX_ATTEMPTS);
  if (pending.length === 0) return result;

  const tokens = await store.tokens([...new Set(pending.map((n) => n.userId))]);
  const messages: { notification: PendingNotification; message: ExpoMessage }[] = [];
  for (const n of pending) {
    const mine = tokens.filter((t) => t.userId === n.userId);
    if (mine.length === 0) {
      // Cihazı yok (izin vermemiş / uygulamayı açmamış): teslim edilecek yer yok, kapatılır.
      await store.markSent(n.id, 'no_device');
      result.noDevice++;
      continue;
    }
    for (const t of mine) {
      messages.push({
        notification: n,
        message: {
          to: t.token,
          title: n.title,
          body: n.body,
          sound: 'default',
          priority: 'high',
          channelId: 'default',
          data: { planId: n.planId, notificationId: n.id },
        },
      });
    }
  }

  const ok = new Set<string>();
  const errors = new Map<string, string>();
  const dead = new Set<string>();
  for (let i = 0; i < messages.length; i += BATCH) {
    const chunk = messages.slice(i, i + BATCH);
    let tickets: ExpoTicket[];
    try {
      tickets = await send(chunk.map((c) => c.message));
    } catch (e) {
      for (const c of chunk) errors.set(c.notification.id, String((e as Error).message ?? e).slice(0, 200));
      continue;
    }
    tickets.forEach((t, j) => {
      const c = chunk[j]!;
      if (t.status === 'ok') ok.add(c.notification.id);
      else {
        if (t.details?.error === 'DeviceNotRegistered') dead.add(c.message.to);
        errors.set(c.notification.id, (t.details?.error ?? t.message ?? 'expo_error').slice(0, 200));
      }
    });
  }

  for (const n of pending) {
    if (!messages.some((m) => m.notification.id === n.id)) continue;
    if (ok.has(n.id)) {
      await store.markSent(n.id, null); // en az bir cihaza ulaştı
      result.sent++;
    } else {
      await store.markFailed(n.id, n.attempts + 1, errors.get(n.id) ?? 'unknown');
      result.failed++;
    }
  }
  if (dead.size > 0) {
    await store.disableTokens([...dead]);
    result.disabledTokens = dead.size;
  }
  return result;
}
