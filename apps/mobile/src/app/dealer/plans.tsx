import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { router } from 'expo-router';
import { View } from 'react-native';
import { PlanList } from '@/components/PlanList';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';

/**
 * Bayi → Planlar: bayinin bütün gübreleme planları (sahip + tüm çalışanlar). Açılışta Bugün;
 * Bugün · Dün · Tarih seç; çiftçi adıyla arama. İptal edilenler burada yok (Diğer → İptal Edilenler).
 */
export default function Plans() {
  const { membership } = useMyDealer();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership?.dealerName ?? tr.appName} title={tr.plan.title} />
      {membership ? (
        <PlanList
          mode="dealer"
          dealerId={membership.dealerId}
          header={
            <BigButton
              title={tr.plan.newPlan}
              hint={tr.plan.newPlanHint}
              onPress={() => router.push('/plans/pick-field')}
            />
          }
        />
      ) : null}
    </View>
  );
}
