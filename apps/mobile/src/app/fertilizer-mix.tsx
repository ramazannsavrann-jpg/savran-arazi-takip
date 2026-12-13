import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { FertilizerMix } from '@/components/FertilizerMix';
import { TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';

/** Diğer → Gübre Karışımı (bayi sahibi + çalışan): aynı bidona konmayan gübreler. Salt okunur. */
export default function DealerFertilizerMix() {
  const { session, membership } = useMyDealer();

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership) return <Redirect href="/dealer-pending" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
        label={membership.dealerName}
        title={tr.fertMix.title}
        subtitle={tr.fertMix.subtitle}
      />
      <FertilizerMix />
    </View>
  );
}
