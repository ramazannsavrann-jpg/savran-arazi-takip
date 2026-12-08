import { tr } from '@savran/i18n';
import { Redirect, Tabs } from 'expo-router';
import { NavyTabBar } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';
import { usePushForFarmer } from '@/lib/push';

/** Çiftçi menüsü: Planlarım · Arazilerim · Profil. Giriş gerekir. Push: izin + cihaz kaydı + dokununca plan. */
export default function FarmerLayout() {
  const { session } = useAuth();
  const t = tr.farmerTabs;
  usePushForFarmer(session?.user.id);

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
