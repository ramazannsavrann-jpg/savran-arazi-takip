import { tr } from '@savran/i18n';
import type { Farmer } from '@savran/supabase-client';
import { fontFamily } from '@savran/theme';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Lead, ListCard } from './ListCard';

/** Çiftçi satırı: baş harf yuvarlağı, ad, köy/ilçe · telefon, uygulamaya bağlıysa yeşil hap. */
export function FarmerCard({ farmer, onPress }: { farmer: Farmer; onPress: () => void }) {
  const place = [farmer.village, farmer.district].filter(Boolean).join(' / ');
  return (
    <ListCard
      onPress={onPress}
      accessibilityLabel={[farmer.fullName, place, farmer.phone].filter(Boolean).join(', ')}
      lead={<Lead name={farmer.fullName} />}
      title={farmer.fullName}
      lines={[[place, farmer.phone].filter(Boolean).join(' · ')]}
      footer={
        farmer.linked ? (
          <View style={s.pill}>
            <Text style={s.pillText}>✓ {tr.farmers.linkedBadge}</Text>
          </View>
        ) : null
      }
    />
  );
}

const s = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
  },
  pillText: { fontFamily, fontSize: 13, fontWeight: '700', color: '#166534' },
});
