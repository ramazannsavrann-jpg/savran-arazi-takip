import { tr } from '@savran/i18n';
import { Redirect, Tabs } from 'expo-router';
import { NavyTabBar } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';

/** Çiftçi menüsü: Planlarım · Arazilerim · Profil. Giriş gerekir. */
export default function FarmerLayout() {
  const { session } = useAuth();
  const t = tr.farmerTabs;

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <NavyTabBar {...props} />}>
      <Tabs.Screen name="plans" options={{ title: t.plans }} />
      <Tabs.Screen name="fields" options={{ title: t.fields }} />
      <Tabs.Screen name="profile" options={{ title: t.profile }} />
    </Tabs>
  );
}
