import { tr } from '@savran/i18n';
import { colors, entryColors } from '@savran/theme';
import { Redirect } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Icon } from '@/components/Icon';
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
        {/* Üç giriş, üç renk (Ramazan, 2026-12-22): bayi mavi, çalışan mor, çiftçi yeşil. */}
        <BigButton
          title={tr.roleSelect.dealer}
          hint={tr.roleSelect.dealerHint}
          style={{ backgroundColor: entryColors.dealer }}
          icon={<Icon name="shop" size={30} color={colors.white} />}
          chevron
          onPress={() => chooseRole('dealer')}
        />
        <BigButton
          title={tr.roleSelect.employee}
          hint={tr.roleSelect.employeeHint}
          style={{ backgroundColor: entryColors.employee, shadowColor: entryColors.employee }}
          icon={<Icon name="users" size={30} color={colors.white} />}
          chevron
          onPress={() => chooseRole('dealer', true)}
        />
        <BigButton
          title={tr.roleSelect.farmer}
          style={{ backgroundColor: entryColors.farmer, shadowColor: entryColors.farmer }}
          icon={<Icon name="leaf" size={30} color={colors.white} />}
          chevron
          hint={tr.roleSelect.farmerHint}
          onPress={() => chooseRole('farmer')}
        />
      </ScrollView>
    </View>
  );
}
