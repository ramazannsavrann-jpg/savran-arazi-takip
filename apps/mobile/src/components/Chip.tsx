import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import type { ReactNode } from 'react';

/** Filtre düğmesi (Bugün · Dün…, Tümü · Hiç gidilmeyen…): yükseklik 52, seçili olan mavi. */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && s.chipOn]}
    >
      <Text style={[s.chipText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ children }: { children: ReactNode }) {
  return <View style={s.chips}>{children}</View>;
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 52,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 26,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.navy },
});
