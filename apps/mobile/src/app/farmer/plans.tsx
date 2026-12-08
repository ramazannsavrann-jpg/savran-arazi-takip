import { tr } from '@savran/i18n';
import { colors, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { View } from 'react-native';
import { TextLink } from '@/components/form';
import { PlanList } from '@/components/PlanList';
import { Body, BigButton, TopBand } from '@/components/ui';
import { useMyDealers } from '@/lib/dealers';

/**
 * Çiftçi → Planlarım: bayilerinin gönderdiği planlar (yalnız görüntüleme); iptaller ayrı bağlantıda.
 * Hiç bayisi yoksa en üstte büyük "Bayi kodunu gir".
 */
export default function MyPlans() {
  const dealers = useMyDealers();
  const noDealer = dealers !== null && dealers.length === 0;
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.farmerTabs.plans} />
      {noDealer ? (
        <View style={{ padding: sizes.screenPadding, gap: 16 }}>
          <Body>{tr.link.noDealerHint}</Body>
          <BigButton
            title={tr.link.enterTitle}
            hint={tr.link.enterHint}
            onPress={() => router.push('/baglan')}
          />
        </View>
      ) : (
        <PlanList
          mode="farmer"
          footer={<TextLink title={tr.plan.cancelled} onPress={() => router.push('/plans/cancelled')} />}
        />
      )}
    </View>
  );
}
