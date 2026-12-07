import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { Redirect } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { HOME } from '@/lib/routes';

/**
 * Açılış: "Bayi girişi" / "Çiftçi girişi". Seçim cihazda hatırlanır.
 * Rol seçiliyse: oturum varsa rolün ana ekranı, yoksa giriş ekranı.
 */
export default function RoleSelect() {
  const { session, role, chooseRole } = useAuth();

  if (session === undefined || role === undefined) return null;
  if (role) return <Redirect href={session ? HOME[role] : '/auth/sign-in'} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.roleSelect.title} subtitle={tr.roleSelect.subtitle} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <BigButton
          title={tr.roleSelect.dealer}
          hint={tr.roleSelect.dealerHint}
          onPress={() => chooseRole('dealer')}
        />
        <BigButton
          variant="secondary"
          title={tr.roleSelect.farmer}
          hint={tr.roleSelect.farmerHint}
          onPress={() => chooseRole('farmer')}
        />
      </ScrollView>
    </View>
  );
}
