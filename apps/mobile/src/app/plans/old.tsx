import { tr } from '@savran/i18n';
import { colors, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { PlanList } from '@/components/PlanList';
import { Body, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';

/** Çiftçi → Planlarım → Eski planlar: aynı araziye daha yenisi gönderilmiş planlar (silinmez, süre dolmaz). */
export default function OldPlans() {
  const { session, role } = useAuth();
  if (session === undefined || role === undefined) return null;
  if (!session) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/farmer/plans'))}
        label={tr.farmerTabs.plans}
        title={tr.plan.mine.olderTitle}
      />
      <PlanList
        mode="farmer_old"
        header={
          <View style={{ paddingBottom: sizes.screenPadding / 2 }}>
            <Body>{tr.plan.mine.olderHint}</Body>
          </View>
        }
      />
    </View>
  );
}
