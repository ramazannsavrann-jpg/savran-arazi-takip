import { tr } from '@savran/i18n';
import { Tabs } from 'expo-router';
import { NavyTabBar } from '@/components/TabBar';

/** Bayi menüsü: Çiftçiler · Ziyaret · Planlar · Harita · Diğer */
export default function DealerLayout() {
  const t = tr.dealerTabs;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <NavyTabBar {...props} />}>
      <Tabs.Screen name="farmers" options={{ title: t.farmers }} />
      <Tabs.Screen name="visits" options={{ title: t.visits }} />
      <Tabs.Screen name="plans" options={{ title: t.plans }} />
      <Tabs.Screen name="map" options={{ title: t.map }} />
      <Tabs.Screen name="more" options={{ title: t.more }} />
    </Tabs>
  );
}
