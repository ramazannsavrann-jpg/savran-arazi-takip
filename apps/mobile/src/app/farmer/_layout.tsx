import { tr } from '@savran/i18n';
import { Tabs } from 'expo-router';
import { NavyTabBar } from '@/components/TabBar';

/** Çiftçi menüsü: Planlarım · Arazilerim · Profil */
export default function FarmerLayout() {
  const t = tr.farmerTabs;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <NavyTabBar {...props} />}>
      <Tabs.Screen name="plans" options={{ title: t.plans }} />
      <Tabs.Screen name="fields" options={{ title: t.fields }} />
      <Tabs.Screen name="profile" options={{ title: t.profile }} />
    </Tabs>
  );
}
