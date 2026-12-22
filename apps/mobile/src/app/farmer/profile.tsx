import { tr } from '@savran/i18n';
import { formatTrDateOfTimestamp } from '@savran/shared';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { NotificationsOff } from '@/components/NotificationsOff';
import { Text } from '@/components/Text';
import { AccountPanel } from '@/components/AccountPanel';
import { Body, BigButton, TopBand } from '@/components/ui';
import { useMyDealers } from '@/lib/dealers';
import { useLanguage } from '@/lib/language';
import { tabBack } from '@/lib/tab-back';

/** Çiftçi → Profil: Satışlarım, bağlı olduğu bayiler, "Başka bayi ekle" (kod gir), hesap. */
export default function Profile() {
  const dealers = useMyDealers();
  const { unitChoice } = useLanguage();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand onBack={() => tabBack('/farmer/profile')} label={tr.appName} title={tr.farmerTabs.profile} />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}>
        {/* Satışlarım (ISTEKLER 32): yalnız çiftçi menüsünde; alt menü 5 sekmede kalsın diye Profil'in en üstünde. */}
        <NotificationsOff />
        <BigButton
          title={tr.sales.title}
          hint={tr.sales.menuHint}
          chevron
          onPress={() => router.push('/sales')}
        />
        <Text style={s.section}>{tr.link.myDealers}</Text>
        {dealers && dealers.length === 0 ? <Body>{tr.link.noDealer}</Body> : null}
        {dealers?.map((d) => (
          <View key={d.dealerId} style={s.card}>
            <Text style={s.title}>{d.dealerName}</Text>
            <Text style={s.meta}>{formatTrDateOfTimestamp(d.linkedAt)}</Text>
          </View>
        ))}
        <BigButton
          variant={dealers && dealers.length > 0 ? 'secondary' : 'primary'}
          title={dealers && dealers.length > 0 ? tr.link.addDealer : tr.link.enterTitle}
          onPress={() => router.push('/baglan')}
        />
        <BigButton variant="secondary" title={tr.textSize.title} onPress={() => router.push('/text-size')} />
        <BigButton variant="secondary" title={tr.language.title} onPress={() => router.push('/language')} />
        {unitChoice ? (
          <BigButton
            variant="secondary"
            title={tr.areaUnit.title}
            onPress={() => router.push('/area-unit')}
          />
        ) : null}
        <BigButton variant="secondary" title={tr.help.title} onPress={() => router.push('/help')} />
        <AccountPanel />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  section: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text },
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
  },
  title: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
