import { tr } from '@savran/i18n';
import { Redirect, Tabs } from 'expo-router';
import { BottomBar } from '@/components/BottomBar';
import type { IconName } from '@/components/Icon';
import { useAuth } from '@/lib/auth';
import { usePushForFarmer } from '@/lib/push';

const ICONS: Record<string, IconName> = {
  plans: 'home',
  fields: 'leaf',
  pesticides: 'drop',
  mix: 'mix',
  profile: 'account',
};

/** Çiftçi alt menüsü: Planlarım · Arazilerim · İlaç Bilgisi · Karışım · Profil (simge + yazı). Giriş gerekir. Push: izin + cihaz kaydı. */
export default function FarmerLayout() {
  const { session } = useAuth();
  const t = tr.farmerTabs;
  usePushForFarmer(session?.user.id);

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{ headerShown: false }}
      tabBar={({ state, descriptors, navigateToTab }) => (
        <BottomBar
          items={state.routes.map((r, i) => ({
            key: r.key,
            label: descriptors[r.key]?.options.title ?? r.name,
            icon: ICONS[r.name] ?? 'home',
            selected: state.index === i,
            onPress: () => state.index !== i && navigateToTab(r.key),
          }))}
        />
      )}
    >
      <Tabs.Screen name="plans" options={{ title: t.plans }} />
      <Tabs.Screen name="fields" options={{ title: t.fields }} />
      <Tabs.Screen name="pesticides" options={{ title: t.pesticides }} />
      <Tabs.Screen name="mix" options={{ title: t.fertMix }} />
      <Tabs.Screen name="profile" options={{ title: t.profile }} />
    </Tabs>
  );
}
