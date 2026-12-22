import { tr } from '@savran/i18n';
import { formatTrDate } from '@savran/shared';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { DatePick } from './DatePick';
import { TextLink } from './form';
import { Text } from './Text';

/** Form içinde tarih: kutuya dokununca takvim açılır (yazarak tarih girilmez). İsteğe bağlıysa "Tarihi sil". */
export function DateField({
  label,
  value,
  onChange,
  hint,
  max,
  clearable = true,
}: {
  label: string;
  value: string | null;
  onChange: (iso: string | null) => void;
  hint?: string;
  max?: string;
  /** false: tarih boş bırakılamaz, "Tarihi sil" gösterilmez. */
  clearable?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <DatePick value={value} max={max} onPick={onChange}>
        {(open) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${value ? formatTrDate(value) : tr.common.pickDate}`}
            onPress={open}
            style={({ pressed }) => [s.box, pressed && { opacity: 0.7 }]}
          >
            <Text style={[s.value, !value && { color: '#7B8794' }]}>
              {value ? formatTrDate(value) : tr.common.pickDate}
            </Text>
            <Text style={s.icon}>📅</Text>
          </Pressable>
        )}
      </DatePick>
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
      {value && clearable ? (
        <TextLink title={tr.common.clearDate} onPress={() => onChange(null)} align="left" />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  box: {
    minHeight: 60,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    borderRadius: sizes.radius,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  value: { fontFamily, fontSize: 20, color: colors.text },
  icon: { fontSize: 22 },
  hint: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
