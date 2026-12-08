import { tr } from '@savran/i18n';
import { formatNumberTr } from '@savran/shared';
import type { Field } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';

/** Arazi satırı: ad, ekili ürün · alan, konum işaretli mi. */
export function FieldCard({ field, onPress, extra }: { field: Field; onPress?: () => void; extra?: string }) {
  const meta = [field.crop, field.areaDecare ? tr.fields.areaShort(formatNumberTr(field.areaDecare)) : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}
    >
      <Text style={s.name}>{field.name}</Text>
      {meta ? <Text style={s.meta}>{meta}</Text> : null}
      {extra ? <Text style={s.meta}>{extra}</Text> : null}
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
    minHeight: 64,
  },
  name: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 17, color: colors.textSecondary },
});
