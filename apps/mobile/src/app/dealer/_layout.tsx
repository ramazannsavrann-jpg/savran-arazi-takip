import { tr } from '@savran/i18n';
import { Redirect, Tabs } from 'expo-router';
import { DealerMenuProvider } from '@/components/DealerMenu';
import { useMyDealer } from '@/lib/auth';

/**
 * Bayi menüsü: Planlar (açılış) · Çiftçiler · Ziyaret · Harita · Diğer.
 * Giriş + bayi üyeliği gerekir; başvuru yoksa / onay bekliyorsa bilgi ekranına gider.
 */
export default function DealerLayout() {
  const { session, membership } = useMyDealer();
  const t = tr.dealerTabs;

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (membership === undefined) return null;
  if (!membership || membership.dealerStatus === 'pending' || membership.dealerStatus === 'rejected') {
    return <Redirect href="/dealer-pending" />;
  }

  return (
    <DealerMenuProvider>
      {/* Alt menü yok: sekmeler soldan açılan menüden (Ramazan, 2026-12-09). */}
      <Tabs screenOptions={{ headerShown: false }} tabBar={() => null}>
        <Tabs.Screen name="plans" options={{ title: t.plans }} />
        <Tabs.Screen name="farmers" options={{ title: t.farmers }} />
        <Tabs.Screen name="visits" options={{ title: t.visits }} />
        <Tabs.Screen name="map" options={{ title: t.map }} />
        <Tabs.Screen name="more" options={{ title: t.more }} />
      </Tabs>
    </DealerMenuProvider>
  );
}
