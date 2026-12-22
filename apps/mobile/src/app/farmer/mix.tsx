import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { View } from 'react-native';
import { FertilizerMix } from '@/components/FertilizerMix';
import { TopBand } from '@/components/ui';
import { tabBack } from '@/lib/tab-back';

/** Çiftçi → Karışım: aynı bidona konmayan gübreler. Salt okunur. */
export default function FarmerFertilizerMix() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => tabBack('/farmer/mix')}
        label={tr.appName}
        title={tr.fertMix.title}
        subtitle={tr.fertMix.subtitle}
      />
      <FertilizerMix />
    </View>
  );
}
