import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { TextLink } from '@/components/form';
import { PlanList } from '@/components/PlanList';
import { TopBand } from '@/components/ui';
import { useAuth, useMyDealer } from '@/lib/auth';

/**
 * İptal Edilenler (bayide Diğer altında; çiftçide Planlarım'dan). Yalnız görüntüleme: silinmez,
 * değiştirilemez, paylaşılamaz. Bayide tarih ve çiftçi araması var.
 */
export default function CancelledPlans() {
  const { role } = useAuth();
  const { session, membership } = useMyDealer();
  if (session === undefined || role === undefined) return null;
  if (!session) return <Redirect href="/" />;
  const farmer = role !== 'dealer';
  if (!farmer && membership === undefined) return null;
  const back = (
    <TextLink
      title={tr.common.back}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={farmer ? tr.farmerTabs.plans : (membership?.dealerName ?? tr.appName)}
        title={tr.plan.cancelled}
      />
      {farmer ? (
        <PlanList mode="farmer_cancelled" footer={back} />
      ) : membership ? (
        <PlanList mode="cancelled" dealerId={membership.dealerId} footer={back} />
      ) : null}
    </View>
  );
}
