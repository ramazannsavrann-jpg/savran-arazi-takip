import { tr } from '@savran/i18n';
import { Redirect, router, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { MoreSheet } from '@/components/MoreSheet';
import { useMyDealer } from '@/lib/auth';
import { onReopenMore } from '@/lib/tab-back';

/**
 * Bayi alt menüsü (KARARLAR 56): Planlar · Çiftçiler · + Yeni plan (ortada) · Ziyaret · Diğer.
 * "Diğer" alttan panel açar (Harita, İptal Edilenler, Katalog, Çalışanlar, Bayi bilgileri, Abonelik, Yazı boyutu,
 * Hesabım). Giriş + bayi üyeliği gerekir; başvuru yoksa / onay bekliyorsa bilgi ekranına gider.
 */
export default function DealerLayout() {
  const { session, membership } = useMyDealer();
  const [more, setMore] = useState(false);
  const t = tr.dealerTabs;

  // "Diğer"den açılan ekrandan geri dönünce panel yeniden açılır. Kısa bekleme: iPhone'da geri dönüş
  // hareketi bitmeden pencere açılırsa görünmeyebiliyor.
  const openedFromMore = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reopen = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMore(true), 400);
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (openedFromMore.current) {
        openedFromMore.current = false;
        reopen();
      }
      return () => clearTimeout(timer.current);
    }, [reopen]),
  );
  useEffect(() => onReopenMore(reopen), [reopen]);

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (membership === undefined) return null;
  if (!membership || membership.dealerStatus === 'pending' || membership.dealerStatus === 'rejected') {
    return <Redirect href="/dealer-pending" />;
  }

  return (
    <>
      <Tabs
        backBehavior="history"
        screenOptions={{ headerShown: false }}
        tabBar={({ state, navigateToTab }) => {
          const current = state.routes[state.index]?.name;
          const tab = (name: string) => () => {
            const r = state.routes.find((x) => x.name === name);
            if (r && current !== name) navigateToTab(r.key);
          };
          return (
            <BottomBar
              items={[
                {
                  key: 'plans',
                  label: t.plans,
                  icon: 'plan',
                  onPress: tab('plans'),
                  selected: current === 'plans',
                },
                {
                  key: 'farmers',
                  label: t.farmers,
                  icon: 'users',
                  onPress: tab('farmers'),
                  selected: current === 'farmers',
                },
                {
                  key: 'new',
                  label: tr.menu.newPlan,
                  icon: 'plus',
                  primary: true,
                  onPress: () => router.push('/plans/pick-field'),
                },
                {
                  key: 'visits',
                  label: t.visits,
                  icon: 'pin',
                  onPress: tab('visits'),
                  selected: current === 'visits',
                },
                {
                  key: 'more',
                  label: t.more,
                  icon: 'grid',
                  onPress: () => setMore(true),
                  selected: current === 'map' || current === 'more',
                },
              ]}
            />
          );
        }}
      >
        <Tabs.Screen name="plans" options={{ title: t.plans }} />
        <Tabs.Screen name="farmers" options={{ title: t.farmers }} />
        <Tabs.Screen name="visits" options={{ title: t.visits }} />
        <Tabs.Screen name="map" options={{ title: t.map }} />
        <Tabs.Screen name="more" options={{ title: tr.menu.account }} />
      </Tabs>
      <MoreSheet
        visible={more}
        onClose={() => setMore(false)}
        onOpenScreen={() => {
          openedFromMore.current = true;
        }}
      />
    </>
  );
}
