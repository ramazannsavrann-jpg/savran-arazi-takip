import { batched } from '@savran/shared';
import { useEffect, useId } from 'react';
import { getSupabase } from './supabase';

type RealtimeChannel = ReturnType<ReturnType<typeof getSupabase>['channel']>;
type Part = { table: string; filter?: string };

/**
 * Olaylar bu süre boyunca toplanır, ekran bir kez tazelenir (yük testi 2026-12-18: bir plan kaydı 2–3 olay
 * doğurur; her olayda yeniden yüklemek ekranı açık her kişi için aynı listeyi 2–3 kez sorguluyordu).
 */
export const LIVE_BATCH_MS = 700;

/**
 * Kanalı açar. Önce oturum okunur ve Realtime'a kullanıcının anahtarı verilir: uygulama/sayfa yeni
 * açıldığında abonelik oturum yüklenmeden kurulursa anonim sayılıyor ve RLS hiçbir olay göndermiyordu
 * (çiftçi telefonunda yenileme sonrası testte bulundu).
 * Kanal adına ekran örneğine özgü ek konur: aynı ekran yığında iki kez açıkken (ör. düzenle → kaydet
 * sonrası iki plan detayı) aynı ada ikinci abonelik eklenince uygulama çöküyordu (testte bulundu).
 */
function open(name: string, parts: Part[], onChange: () => void): () => void {
  const supabase = getSupabase();
  let channel: RealtimeChannel | null = null;
  let closed = false;
  const change = batched(() => {
    if (!closed) onChange();
  }, LIVE_BATCH_MS);
  void (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
    } catch {
      // Oturum okunamazsa yine de abone olunur (en kötü: olay gelmez, ekran odakta tazelenir).
    }
    if (closed) return;
    let ch = supabase.channel(name);
    for (const p of parts) {
      ch = ch.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: p.table, ...(p.filter ? { filter: p.filter } : {}) },
        () => change.call(),
      );
    }
    // Abonelik veritabanına bağlandığı an da bir kez tazelenir: ilk yükleme ile aboneliğin hazır olması
    // arasındaki birkaç saniyede yapılan değişiklik kaçmaz.
    ch.on('system', {}, (payload: { extension?: string; status?: string }) => {
      if (payload?.extension === 'postgres_changes' && payload?.status === 'ok') onChange();
    }).subscribe();
    channel = ch;
  })();
  return () => {
    closed = true;
    change.cancel();
    if (channel) void supabase.removeChannel(channel);
  };
}

/**
 * Anlık senkron (KARARLAR 19): tablodaki değişiklikte onChange çağrılır.
 * key undefined ise abone olunmaz. onChange kararlı olmalı (useCallback).
 */
export function useLiveTable(
  key: string | undefined,
  table: string,
  filter: string | undefined,
  onChange: () => void,
): void {
  const instance = useId();
  useEffect(() => {
    if (!key) return;
    return open(`${key}-${instance}`, [{ table, filter }], onChange);
  }, [key, instance, table, filter, onChange]);
}

/** Birden çok tabloyu tek kanalda dinler (ör. planlar + sürümler). */
export function useLiveTables(key: string | undefined, tables: readonly Part[], onChange: () => void): void {
  const instance = useId();
  const signature = JSON.stringify(tables);
  useEffect(() => {
    if (!key) return;
    return open(`${key}-${instance}`, JSON.parse(signature) as Part[], onChange);
  }, [key, instance, signature, onChange]);
}
