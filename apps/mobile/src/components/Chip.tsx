import { colors, fontFamily, shadow } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import type { ReactNode } from 'react';

/**
 * Bölmeli seçim (KARARLAR 56): gri zemin içinde seçenekler; seçili olan beyaz, gölgeli, ✓ işaretli.
 * Bugün · Dün…, Tümü · Uygulamada…
 */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && s.chipOn]}
    >
      <Text style={[s.chipText, on && s.chipTextOn]}>{on ? `✓ ${label}` : label}</Text>
    </Pressable>
  );
}

export function Chips({ children }: { children: ReactNode }) {
  return <View style={s.chips}>{children}</View>;
}

const s = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: colors.muted,
    alignSelf: 'flex-start',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 12,
  },
  chipOn: { backgroundColor: colors.card, ...shadow },
  chipText: { fontFamily, fontSize: 16, fontWeight: '600', color: colors.textSecondary },
  chipTextOn: { color: colors.text, fontWeight: '700' },
});
