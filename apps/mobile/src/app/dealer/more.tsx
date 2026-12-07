import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { AccountPanel } from '@/components/AccountPanel';
import { Notice } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';

/** Diğer: Gübre kataloğu, İptal Edilenler, (sahipse) Çalışanlar, Bayi bilgileri; herkes için hesap paneli. */
export default function More() {
  const { membership } = useMyDealer();
  const owner = membership?.role === 'owner';
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership?.dealerName ?? tr.appName} title={tr.dealerTabs.more} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        {membership?.dealerStatus === 'suspended' ? (
          <Notice kind="error">{tr.dealerPending.suspendedBody}</Notice>
        ) : null}
        <BigButton title={tr.catalog.title} onPress={() => router.push('/catalog')} />
        <BigButton
          variant="secondary"
          title={tr.plan.cancelled}
          onPress={() => router.push('/plans/cancelled')}
        />
        {owner ? (
          <>
            <BigButton
              variant="secondary"
              title={tr.dealer.employees}
              onPress={() => router.push('/dealer-employees')}
            />
            <BigButton
              variant="secondary"
              title={tr.dealer.info}
              onPress={() => router.push('/dealer-info')}
            />
          </>
        ) : null}
        <AccountPanel />
      </ScrollView>
    </View>
  );
}
