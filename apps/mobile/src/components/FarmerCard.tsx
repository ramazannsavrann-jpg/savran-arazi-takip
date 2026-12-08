import { tr } from '@savran/i18n';
import type { Farmer } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';

/** Çiftçi satırı: büyük ad, altında köy/ilçe ve telefon. Tüm kart dokunulabilir. */
export function FarmerCard({ farmer, onPress }: { farmer: Farmer; onPress: () => void }) {
  const place = [farmer.village, farmer.district].filter(Boolean).join(' / ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[farmer.fullName, place, farmer.phone].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}
    >
      <Text style={s.name}>{farmer.fullName}</Text>
      {place ? <Text style={s.meta}>{place}</Text> : null}
      <Text style={s.meta}>{farmer.phone}</Text>
      {farmer.linked ? <Text style={s.linked}>{tr.farmers.linkedBadge}</Text> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
    minHeight: 72,
  },
  name: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 17, color: colors.textSecondary },
  linked: { fontFamily, fontSize: 15, fontWeight: '700', color: colors.blue },
});
