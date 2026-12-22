import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { View } from 'react-native';
import { PesticideInfo } from '@/components/PesticideInfo';
import { TopBand } from '@/components/ui';
import { tabBack } from '@/lib/tab-back';

/** Çiftçi → İlaç Bilgisi: hasat arası süre ve bombus. Salt okunur. */
export default function FarmerPesticides() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => tabBack('/farmer/pesticides')}
        label={tr.appName}
        title={tr.pesticides.title}
        subtitle={tr.pesticides.subtitle}
      />
      <PesticideInfo />
    </View>
  );
}
