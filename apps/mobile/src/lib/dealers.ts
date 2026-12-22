import { listMyDealers, type LinkedDealer } from '@savran/supabase-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useAuth } from './auth';
import { useLiveTables } from './live';
import { getSupabase } from './supabase';
import { useRetryWhile } from './retry';

/** Çiftçinin bağlı olduğu bayiler (null: henüz bilinmiyor); kod kullanılınca (başka cihazda da) yenilemeden güncellenir. */
export function useMyDealers(): LinkedDealer[] | null {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [dealers, setDealers] = useState<LinkedDealer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    listMyDealers(getSupabase())
      .then((list) => {
        setDealers(list);
        setFailed(false);
      })
      // İnternet hatası "bayisi yok" sayılmaz: null kalır, ekran kod istemez (2026-12-22).
      .catch(() => setFailed(true));
  }, []);
  useFocusEffect(load);
  useRetryWhile(failed, load);
  const tables = useMemo(() => [{ table: 'farmer_links', filter: `user_id=eq.${uid}` }], [uid]);
  useLiveTables(uid ? `bayilerim-${uid}` : undefined, tables, load);
  return dealers;
}
