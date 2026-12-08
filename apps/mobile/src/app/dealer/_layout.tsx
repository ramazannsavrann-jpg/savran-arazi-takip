import { tr } from '@savran/i18n';
import { Redirect, Tabs } from 'expo-router';
import { NavyTabBar } from '@/components/TabBar';
import { useMyDealer } from '@/lib/auth';

/**
 * Bayi menüsü: Ana sayfa · Çiftçiler · Ziyaret · Planlar · Harita · Diğer.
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
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <NavyTabBar {...props} />}>
      <Tabs.Screen name="home" options={{ title: t.home }} />
      <Tabs.Screen name="farmers" options={{ title: t.farmers }} />
      <Tabs.Screen name="visits" options={{ title: t.visits }} />
      <Tabs.Screen name="plans" options={{ title: t.plans }} />
      <Tabs.Screen name="map" options={{ title: t.map }} />
      <Tabs.Screen name="more" options={{ title: t.more }} />
    </Tabs>
  );
}
