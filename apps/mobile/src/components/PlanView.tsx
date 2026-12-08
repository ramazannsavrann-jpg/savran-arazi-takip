import { tr } from '@savran/i18n';
import { amountPerDecareParts, planStatus, type AmountUnit, type VersionFlags } from '@savran/shared';
import { colors, fontFamily, sizes, typography } from '@savran/theme';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';

export type StageLine = {
  key: string;
  name: string;
  /** Formül / marka gibi ikincil bilgi. */
  meta?: string | null;
  dose: number;
  unit: AmountUnit;
  onPress?: () => void;
};

/**
 * Sulama kartı (TASARIM.md "Sulama kartı (C)"): mavi şerit "1. Sulama"; satırda solda gübre adı,
 * sağda büyük dekara miktar ("2 kg" büyük, altında "/dekar"). Toplam miktar YOK.
 */
export function StageCard({
  stageNo,
  lines,
  empty,
  footer,
}: {
  stageNo: number;
  lines: StageLine[];
  empty?: string;
  footer?: ReactNode;
}) {
  return (
    <View style={s.card}>
      <View style={s.strip}>
        <Text style={s.stripText} accessibilityRole="header">
          {tr.plan.stage(stageNo)}
        </Text>
      </View>
      {lines.length === 0 && empty ? <Text style={[s.meta, { padding: 16 }]}>{empty}</Text> : null}
      {lines.map((l, i) => {
        const amount = amountPerDecareParts(l.dose, l.unit);
        const body = (
          <>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.name}>{l.name}</Text>
              {l.meta ? <Text style={s.meta}>{l.meta}</Text> : null}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.amount}>{amount.main}</Text>
              <Text style={s.meta}>{amount.suffix}</Text>
            </View>
          </>
        );
        const rowStyle = [s.row, i > 0 && s.rowDivider];
        const label = `${l.name}, ${amount.main}${amount.suffix}`;
        return l.onPress ? (
          <Pressable
            key={l.key}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={l.onPress}
            style={({ pressed }) => [...rowStyle, pressed && { opacity: 0.7 }]}
          >
            {body}
          </Pressable>
        ) : (
          <View key={l.key} style={rowStyle} accessible accessibilityLabel={label}>
            {body}
          </View>
        );
      })}
      {footer ? <View style={[s.footer, lines.length > 0 && s.rowDivider]}>{footer}</View> : null}
    </View>
  );
}

export function statusText(v: VersionFlags): string {
  return tr.plan.status[planStatus(v)];
}

/** Durum etiketi: taslak sarı, gönderildi/paylaşıldı mavi. */
export function StatusPill({ flags, cancelled = false }: { flags: VersionFlags; cancelled?: boolean }) {
  const draft = !cancelled && planStatus(flags) === 'draft';
  const text = cancelled ? tr.plan.status.cancelled : statusText(flags);
  return (
    <View
      style={[
        s.pill,
        cancelled
          ? { backgroundColor: '#FEF3F2', borderColor: '#B42318' }
          : draft
            ? { backgroundColor: '#FFF7E6', borderColor: '#B54708' }
            : { backgroundColor: '#EAF4FF', borderColor: colors.blue },
      ]}
    >
      <Text style={[s.pillText, { color: cancelled ? '#7A271A' : draft ? '#7A2E0E' : colors.navy }]}>
        {text}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    overflow: 'hidden',
  },
  strip: { backgroundColor: colors.blue, paddingHorizontal: 16, paddingVertical: 12 },
  stripText: { ...typography.stageTitle, fontFamily, color: colors.white },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: '#C9D6E2' },
  name: { ...typography.productName, fontFamily, color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  amount: { ...typography.amount, fontFamily, color: colors.text },
  footer: { padding: 12, gap: 8 },
  pill: {
    alignSelf: 'flex-start',
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pillText: { fontFamily, fontSize: 16, fontWeight: '700' },
});
