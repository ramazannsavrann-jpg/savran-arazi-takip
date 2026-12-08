import { listMyDealers, type LinkedDealer } from '@savran/supabase-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useAuth } from './auth';
import { useLiveTables } from './live';
import { getSupabase } from './supabase';

/** Çiftçinin bağlı olduğu bayiler; kod kullanılınca (başka cihazda da) yenilemeden güncellenir. */
export function useMyDealers(): LinkedDealer[] | null {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [dealers, setDealers] = useState<LinkedDealer[] | null>(null);
  const load = useCallback(() => {
    listMyDealers(getSupabase())
      .then(setDealers)
      .catch(() => setDealers((d) => d ?? []));
  }, []);
  useFocusEffect(load);
  const tables = useMemo(() => [{ table: 'farmer_links', filter: `user_id=eq.${uid}` }], [uid]);
  useLiveTables(uid ? `bayilerim-${uid}` : undefined, tables, load);
  return dealers;
}
