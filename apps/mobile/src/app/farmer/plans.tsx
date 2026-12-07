import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { router } from 'expo-router';
import { View } from 'react-native';
import { TextLink } from '@/components/form';
import { PlanList } from '@/components/PlanList';
import { TopBand } from '@/components/ui';

/** Çiftçi → Planlarım: bayilerinin gönderdiği planlar (yalnız görüntüleme); iptaller ayrı bağlantıda. */
export default function MyPlans() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.farmerTabs.plans} />
      <PlanList
        mode="farmer"
        footer={<TextLink title={tr.plan.cancelled} onPress={() => router.push('/plans/cancelled')} />}
      />
    </View>
  );
}
