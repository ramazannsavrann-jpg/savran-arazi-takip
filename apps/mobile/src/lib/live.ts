import { useEffect } from 'react';
import { getSupabase } from './supabase';

/**
 * Anlık senkron (KARARLAR 19): tablodaki değişiklikte onChange çağrılır.
 * Abonelik veritabanına bağlandığı an ("Subscribed to PostgreSQL") da bir kez çağrılır: ilk yükleme ile
 * aboneliğin hazır olması arasındaki birkaç saniyede yapılan değişiklik böylece kaçmaz.
 * key undefined ise abone olunmaz. onChange kararlı olmalı (useCallback).
 */
export function useLiveTable(
  key: string | undefined,
  table: string,
  filter: string | undefined,
  onChange: () => void,
): void {
  useEffect(() => {
    if (!key) return;
    const supabase = getSupabase();
    const channel = supabase
      .channel(key)
      .on('postgres_changes', { event: '*', schema: 'public', table, ...(filter ? { filter } : {}) }, () =>
        onChange(),
      )
      .on('system', {}, (payload: { extension?: string; status?: string }) => {
        if (payload?.extension === 'postgres_changes' && payload?.status === 'ok') onChange();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [key, table, filter, onChange]);
}
