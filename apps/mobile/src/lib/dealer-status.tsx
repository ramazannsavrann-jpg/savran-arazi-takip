import type { SubscriptionStatus } from '@savran/shared';
import { getDealerSubscription, type DealerMembership } from '@savran/supabase-client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './auth';
import { useLiveTables } from './live';
import { dealerMemberships } from './memberships';
import { getSupabase } from './supabase';

/**
 * Bayi rolünde: üyelik + abonelik durumu (Faz 15). Üst bant (TopBand) buradan "salt okunur" / "bitiyor"
 * uyarısını gösterir. Yazma yetkisinin asıl denetimi sunucuda (RLS); bu yalnız bilgilendirme.
 * Uygulama öne gelince ve abonelik/ayar değişince (Realtime) yenilenir.
 */
type DealerStatus = { membership: DealerMembership | null; subscription: SubscriptionStatus | null };

const Ctx = createContext<DealerStatus>({ membership: null, subscription: null });

export function DealerStatusProvider({ children }: { children: ReactNode }) {
  const { session, role } = useAuth();
  const userId = role === 'dealer' ? session?.user.id : undefined;
  const [state, setState] = useState<DealerStatus & { userId?: string }>({
    membership: null,
    subscription: null,
  });
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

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
      } catch {
        // Ağ hatası: önceki durum kalır (uyarı yanlışlıkla kaybolmasın / çıkmasın).
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, tick]);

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

  const value: DealerStatus =
    userId && state.userId === userId ? state : { membership: null, subscription: null };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDealerStatus(): DealerStatus {
  return useContext(Ctx);
}
