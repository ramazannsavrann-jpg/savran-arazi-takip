import { STORE_PLANS, storeSaving } from '@savran/shared';
import { syncStorePurchase } from '@savran/supabase-client';
import { requireOptionalNativeModule } from 'expo';
import type { ProductSubscription, Purchase } from 'expo-iap';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { StoreHook, StoreMessage, StorePlan } from './store-types';
import { getSupabase } from './supabase';

/**
 * Mağaza ödemesi (KARARLAR 90). Ödeme modülü yalnız build 10 ve sonrasında var; aynı kod otomatik güncellemeyle eski
 * sürüme de gittiği için modül yoksa hiç yüklenmez ("uygulamayı güncelleyin" yazılır).
 */
const iap = requireOptionalNativeModule('ExpoIap')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('expo-iap') as typeof import('expo-iap'))
  : null;

export const DEVICE_STORE: 'apple' | 'google' | null = Platform.OS === 'ios' ? 'apple' : 'google';
const SKUS = STORE_PLANS.map((p) => p.id);

/** Google: teklifsiz (indirimsiz) ana planın jetonu; satın almada zorunlu. */
function offerToken(p: ProductSubscription): string | undefined {
  const offers = (p.subscriptionOffers ?? []).filter((o) => o.offerTokenAndroid);
  const base = offers.find((o) => (o.pricingPhasesAndroid?.pricingPhaseList.length ?? 1) === 1);
  return (base ?? offers[0])?.offerTokenAndroid ?? undefined;
}

export function useStore(dealerId: string | undefined, enabled: boolean, onActive: () => void): StoreHook {
  const [state, setState] = useState<StoreHook['state']>(iap ? 'loading' : 'update');
  const [plans, setPlans] = useState<StorePlan[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<StoreMessage | null>(null);
  const [attempt, setAttempt] = useState(0);
  const products = useRef(new Map<string, ProductSubscription>());
  const done = useRef(onActive);
  useEffect(() => {
    done.current = onActive;
  });

  /** Sunucu mağazadan doğrulayıp bayiye işlemeden satın alma "bitti" sayılmaz; hata olursa mağaza yeniden bildirir. */
  const deliver = useCallback(
    async (purchase: Purchase) => {
      if (!iap || !dealerId || !DEVICE_STORE) return null;
      if (purchase.purchaseState === 'pending') return { ok: false, error: 'not_active' } as const;
      const id = DEVICE_STORE === 'apple' ? purchase.transactionId : purchase.purchaseToken;
      if (!id) return { ok: false, error: 'not_found' } as const;
      const r = await syncStorePurchase(getSupabase(), { store: DEVICE_STORE, id, dealerId });
      if (r.ok) await iap.finishTransaction({ purchase, isConsumable: false }).catch(() => undefined);
      return r;
    },
    [dealerId],
  );

  useEffect(() => {
    if (!iap || !enabled || !dealerId) return;
    let alive = true;
    const bought = iap.purchaseUpdatedListener((purchase) => {
      if (!SKUS.includes(purchase.productId)) return;
      void deliver(purchase).then((r) => {
        if (!alive || !r) return;
        setBusy(null);
        if (!r.ok) return setMessage({ kind: 'error', text: r.error });
        if (!r.active) return;
        setMessage({ kind: 'info', text: 'bought' });
        done.current();
      });
    });
    const failed = iap.purchaseErrorListener((e) => {
      if (!alive) return;
      setBusy(null);
      // Kişi kendisi vazgeçtiyse hata yazılmaz.
      if (e.code !== iap.ErrorCode.UserCancelled) setMessage({ kind: 'error', text: 'purchase' });
    });
    void (async () => {
      try {
        await iap.initConnection();
        const list = ((await iap.fetchProducts({ skus: SKUS, type: 'subs' })) ?? []) as ProductSubscription[];
        if (!alive) return;
        products.current = new Map(list.map((p) => [p.id, p]));
        const monthly = list.find((p) => p.id === STORE_PLANS.find((x) => x.kind === 'monthly')?.id)?.price;
        const found = STORE_PLANS.flatMap((plan) => {
          const p = products.current.get(plan.id);
          return p
            ? [{ ...plan, price: p.displayPrice, saving: storeSaving(plan.kind, p.price, monthly) }]
            : [];
        });
        setPlans(found);
        setState(found.length ? 'ready' : 'failed');
      } catch {
        if (alive) setState('failed');
      }
    })();
    return () => {
      alive = false;
      bought.remove();
      failed.remove();
      void iap.endConnection().catch(() => undefined);
    };
  }, [dealerId, enabled, attempt, deliver]);

  const buy = useCallback(
    async (planId: string) => {
      const product = products.current.get(planId);
      if (!iap || !dealerId || !product) return;
      setMessage(null);
      setBusy(planId);
      const token = offerToken(product);
      try {
        // Sonuç yukarıdaki dinleyiciye gelir. Bayi kimliği satın almaya yazılır: uygulama kapansa da sunucu bulur.
        await iap.requestPurchase({
          type: 'subs',
          request: {
            apple: { sku: planId, appAccountToken: dealerId },
            google: {
              skus: [planId],
              obfuscatedAccountId: dealerId,
              ...(token ? { subscriptionOffers: [{ sku: planId, offerToken: token }] } : null),
            },
          },
        });
      } catch {
        // Hata dinleyiciye de gelir; burada yalnız düğme açılır.
        setBusy(null);
      }
    },
    [dealerId],
  );

  const restore = useCallback(async () => {
    if (!iap) return;
    setMessage(null);
    setBusy('restore');
    const find = async (): Promise<StoreMessage> => {
      const owned = (await iap.getAvailablePurchases()).filter((p) => SKUS.includes(p.productId));
      let result: StoreMessage = { kind: 'info', text: 'restoreNone' };
      for (const p of owned) {
        const r = await deliver(p);
        if (r?.ok && r.active) return { kind: 'info', text: 'restored' };
        if (r && !r.ok) result = { kind: 'error', text: r.error };
      }
      return result;
    };
    try {
      // Önce cihazdaki kayda bakılır. Mağazayla eşitleme Apple hesabı şifresi sorar; yalnız kayıt yoksa yapılır
      // (TestFlight denemesi, 2026-12-23).
      let result = await find();
      if (result.text === 'restoreNone') {
        await iap.restorePurchases();
        result = await find();
      }
      setMessage(result);
      if (result.text === 'restored') done.current();
    } catch {
      setMessage({ kind: 'error', text: 'store_unavailable' });
    }
    setBusy(null);
  }, [deliver]);

  const reload = useCallback(() => {
    setState('loading');
    setAttempt((n) => n + 1);
  }, []);

  const manage = useCallback(async () => {
    await iap
      ?.deepLinkToSubscriptions({ skuAndroid: SKUS[0], packageNameAndroid: 'com.aisaasavran.arazitakip' })
      .catch(() => undefined);
  }, []);

  return { state, plans, busy, message, buy, restore, reload, manage };
}
