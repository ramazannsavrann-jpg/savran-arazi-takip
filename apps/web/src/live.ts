import { useEffect, useId, useState } from 'react';
import { getSupabase } from './supabase';

type Part = { table: string; filter?: string };
type RealtimeChannel = ReturnType<ReturnType<typeof getSupabase>['channel']>;

/**
 * Anlık senkron (KARARLAR 19): tablolardaki değişiklikte onChange çağrılır (RLS: yalnız yetkili satırlar).
 * Mobildeki useLiveTables ile aynı yöntem: önce oturum anahtarı Realtime'a verilir, abonelik veritabanına
 * bağlandığı an bir kez daha tazelenir (ilk saniyelerdeki değişiklik kaçmasın). key undefined → abone olunmaz.
 * onChange kararlı olmalı (useCallback).
 */
export function useLive(key: string | undefined, tables: readonly Part[], onChange: () => void): void {
  const instance = useId();
  const signature = JSON.stringify(tables);
  useEffect(() => {
    if (!key) return;
    const parts = JSON.parse(signature) as Part[];
    const supabase = getSupabase();
    let channel: RealtimeChannel | null = null;
    let closed = false;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      } catch {
        // oturum okunamazsa yine de abone olunur
      }
      if (closed) return;
      let ch = supabase.channel(`${key}-${instance}`);
      for (const p of parts) {
        ch = ch.on(
          'postgres_changes',
          { event: '*', schema: 'public', table: p.table, ...(p.filter ? { filter: p.filter } : {}) },
          () => onChange(),
        );
      }
      ch.on('system', {}, (payload: { extension?: string; status?: string }) => {
        if (payload?.extension === 'postgres_changes' && payload?.status === 'ok') onChange();
      }).subscribe();
      channel = ch;
    })();
    return () => {
      closed = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [key, instance, signature, onChange]);
}

/** Arama kutusu için kısa gecikme (her tuşta sorgu atılmasın). */
export function useDebounced(value: string, ms = 250): string {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
