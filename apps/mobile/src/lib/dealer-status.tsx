import { isSubscriptionReadOnly, type SubscriptionStatus } from '@savran/shared';
import {
  getDealerSubscription,
  refreshStoreSubscription,
  type DealerMembership,
} from '@savran/supabase-client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { useAuth } from './auth';
import { useLanguage } from './language';
import { useLiveTables } from './live';
import { dealerMemberships } from './memberships';
import { getSupabase } from './supabase';

/**
 * Bayi rolünde: üyelik + abonelik durumu (Faz 15). Üst bant (TopBand) buradan "salt okunur" / "bitiyor"
 * uyarısını gösterir. Yazma yetkisinin asıl denetimi sunucuda (RLS); bu yalnız bilgilendirme.
 * Uygulama öne gelince ve abonelik/ayar değişince (Realtime) yenilenir.
 */
type DealerStatus = { membership: DealerMembership | null; subscription: SubscriptionStatus | null };
type DealerStatusValue = DealerStatus & { refresh: () => void };

const EMPTY: DealerStatus = { membership: null, subscription: null };
const Ctx = createContext<DealerStatusValue>({ ...EMPTY, refresh: () => {} });

export function DealerStatusProvider({ children }: { children: ReactNode }) {
  const { session, role } = useAuth();
  const userId = role === 'dealer' ? session?.user.id : undefined;
  const [state, setState] = useState<DealerStatus & { userId?: string }>({
    membership: null,
    subscription: null,
  });
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  const asked = useRef<string | undefined>(undefined);

  const { setCountry } = useLanguage();
  const country = state.userId === userId ? state.membership?.country : undefined;
  useEffect(() => {
    if (userId && country) setCountry(country);
  }, [userId, country, setCountry]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    void (async () => {
      try {
        const supabase = getSupabase();
        const membership = (await dealerMemberships.load(userId, { fresh: tick > 0 }))[0] ?? null;
        const subscription =
          membership && membership.dealerStatus === 'active'
            ? await getDealerSubscription(supabase, membership.dealerId)
            : null;
        if (alive) setState({ userId, membership, subscription });
        // Süre bitmiş görünüyorsa mağazadan bir kez yeniden sorulur (yenileme bildirimi gecikmiş olabilir).
        if (membership && isSubscriptionReadOnly(subscription) && asked.current !== subscription?.today) {
          asked.current = subscription?.today;
          await refreshStoreSubscription(supabase, membership.dealerId);
          if (alive) refresh();
        }
      } catch {
        // Ağ hatası: önceki durum kalır (uyarı yanlışlıkla kaybolmasın / çıkmasın).
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, tick, refresh]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const dealerId = state.userId === userId ? state.membership?.dealerId : undefined;
  useLiveTables(
    dealerId ? `bayi-durum-${dealerId}` : undefined,
    [
      { table: 'dealer_subscriptions', filter: `dealer_id=eq.${dealerId}` },
      { table: 'app_settings' },
      { table: 'dealers', filter: `id=eq.${dealerId}` },
    ],
    refresh,
  );

  const current = userId && state.userId === userId ? state : EMPTY;
  const value = useMemo(
    () => ({ membership: current.membership, subscription: current.subscription, refresh }),
    [current.membership, current.subscription, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDealerStatus(): DealerStatusValue {
  return useContext(Ctx);
}
