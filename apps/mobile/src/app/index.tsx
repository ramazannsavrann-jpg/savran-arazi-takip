import { tr } from '@savran/i18n';
import { colors, entryColors } from '@savran/theme';
import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { OpeningIntro } from '@/components/OpeningIntro';
import { BigButton } from '@/components/ui';
import { Text } from '@/components/Text';
import { useAuth } from '@/lib/auth';
import { HOME } from '@/lib/routes';

/**
 * Açılış: üstte kısa tanıtım, altta "Bayi girişi" / "Çiftçi girişi". Seçim cihazda hatırlanır.
 * Rol seçiliyse: oturum varsa rolün ana ekranı, yoksa giriş ekranı.
 */
export default function RoleSelect() {
  const { session, role, chooseRole } = useAuth();
  const insets = useSafeAreaInsets();

  if (session === undefined || role === undefined) return null;
  if (role) return <Redirect href={session ? HOME[role] : '/auth/sign-in'} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.navy }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 14 }}
      bounces={false}
    >
      <OpeningIntro />
      <View style={[styles.entry, { paddingBottom: insets.bottom + 18 }]}>
        <Text style={styles.question} accessibilityRole="header">
          {tr.roleSelect.subtitle}
        </Text>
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
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  entry: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 10,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
  },
  question: { marginBottom: 2, color: colors.text, fontSize: 19, fontWeight: '800' },
});
