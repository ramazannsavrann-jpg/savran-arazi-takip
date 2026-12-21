import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SaleChannel, SaleUnit } from '@savran/shared';
import { listMySales, type SaleRecord, type SaleSeason } from '@savran/supabase-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getSupabase } from './supabase';

/**
 * Satışlarım verisi: ekran her açıldığında yenilenir (yalnız çevrimiçi; önbellek yok, CLAUDE.md §4).
 * failed: son yükleme başarısız (internet yok vb.).
 */
export function useMySales() {
  const [data, setData] = useState<{ seasons: SaleSeason[]; sales: SaleRecord[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void tick; // yeniden yükleme sayacı
      listMySales(getSupabase())
        .then((d) => alive && (setData(d), setFailed(false)))
        .catch(() => alive && setFailed(true));
      return () => {
        alive = false;
      };
    }, [tick]),
  );
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, failed, reload };
}

/** "Son kullanılan hazır gelir" (ISTEKLER 32): sezon, birim, satış şekli ve komisyon oranı cihazda saklanır. */
export type SaleDefaults = {
  seasonId?: string;
  unit?: SaleUnit;
  channel?: SaleChannel;
  commissionPct?: number;
};
const KEY = 'satislarim.son';

export async function loadSaleDefaults(): Promise<SaleDefaults> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SaleDefaults) : {};
  } catch {
    return {};
  }
}

export async function saveSaleDefaults(patch: SaleDefaults): Promise<void> {
  try {
    const cur = await loadSaleDefaults();
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...cur, ...patch }));
  } catch {
    // saklanamazsa bir sonraki satışta boş gelir; kayıt etkilenmez
  }
}

/** Bugün (telefonun yerel günü), "YYYY-AA-GG". */
export function localToday(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
