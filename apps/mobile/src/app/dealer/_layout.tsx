import { tr } from '@savran/i18n';
import { Redirect, Tabs } from 'expo-router';
import { NavyTabBar } from '@/components/TabBar';
import { useAuth, useDealerMemberships } from '@/lib/auth';

/** Bayi menüsü: Çiftçiler · Ziyaret · Planlar · Harita · Diğer. Giriş + aktif bayi üyeliği gerekir. */
export default function DealerLayout() {
  const { session } = useAuth();
  const { memberships } = useDealerMemberships(session?.user.id);
  const t = tr.dealerTabs;

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (memberships === undefined) return null;
  if (!memberships || memberships.length === 0) return <Redirect href="/dealer-pending" />;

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
