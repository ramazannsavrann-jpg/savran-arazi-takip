import { colors, fontFamily, shadow } from '@savran/theme';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/Text';
import type { ReactNode } from 'react';

/**
 * Bölmeli seçim (KARARLAR 56): gri zemin içinde seçenekler; seçili olan beyaz, gölgeli, ✓ işaretli.
 * Bugün · Dün…, Tümü · Uygulamada…
 */
export function Chip({
  label,
  on,
  onPress,
  icon,
  style,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  /** Etiketin önündeki küçük simge (ör. İlaç Bilgisi bitki düğmeleri). */
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && s.chipOn, style]}
    >
      {on ? <Text style={[s.chipText, s.chipTextOn]}>✓</Text> : null}
      {icon}
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.chips, style]}>{children}</View>;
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
  },
  chipOn: { backgroundColor: colors.card, ...shadow },
  chipText: { fontFamily, fontSize: 16, fontWeight: '600', color: colors.textSecondary },
  chipTextOn: { color: colors.text, fontWeight: '700' },
});
