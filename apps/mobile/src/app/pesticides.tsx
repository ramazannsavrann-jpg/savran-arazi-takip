import { tr } from '@savran/i18n';
import { HOME_COUNTRY } from '@savran/shared';
import { colors } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { PesticideInfo } from '@/components/PesticideInfo';
import { TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';

/** Diğer → İlaç Bilgisi (bayi sahibi + çalışan): hasat arası süre ve bombus. Salt okunur. */
export default function DealerPesticides() {
  const { session, membership } = useMyDealer();

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership) return <Redirect href="/dealer-pending" />;

  if (membership.country !== HOME_COUNTRY) return <Redirect href="/dealer/plans" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
        label={membership.dealerName}
        title={tr.pesticides.title}
        subtitle={tr.pesticides.subtitle}
      />
      <PesticideInfo />
    </View>
  );
}
