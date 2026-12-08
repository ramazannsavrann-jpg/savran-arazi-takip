import { tr } from '@savran/i18n';
import { amountPerDecareParts, planStatus, type AmountUnit, type VersionFlags } from '@savran/shared';
import { colors, fontFamily, sizes, stageColor, typography } from '@savran/theme';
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
 * Sulama kartı (TASARIM.md "Sulama kartı (C)"): renkli şerit "1. Sulama" (her sulama ayrı renk) ve sağında bir kez
 * "dekar başına"; satırda solda gübre adı, sağda büyük miktar ("2 kg"). Toplam miktar YOK (Ramazan, 2026-12-09).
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
      <View style={[s.strip, { backgroundColor: stageColor(stageNo) }]}>
        <Text style={s.stripText} accessibilityRole="header">
          {tr.plan.stage(stageNo)}
        </Text>
        {lines.length > 0 ? <Text style={s.stripNote}>{tr.plan.perDecareStrip}</Text> : null}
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
            <Text style={s.amount}>{amount.main}</Text>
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
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: sizes.radius,
    overflow: 'hidden',
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  stripText: { ...typography.stageTitle, fontFamily, color: colors.white },
  stripNote: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.white },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.line },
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
  alert: { backgroundColor: colors.alert, borderRadius: sizes.radius, padding: 16 },
  alertText: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.white, lineHeight: 26 },
  endRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  endLine: { flex: 1, height: 2, backgroundColor: colors.line },
  endText: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.textSecondary },
});

/** Çok sulamalı planda en üstte koyu turuncu uyarı (Ramazan, 2026-12-09: yaşlı çiftçi alttaki sulamayı kaçırmasın). */
export function MultiStageAlert({ count }: { count: number }) {
  if (count < 2) return null;
  return (
    <View style={s.alert} accessibilityRole="alert">
      <Text style={s.alertText}>{tr.plan.multiStage(count)}</Text>
    </View>
  );
}

/** Son sulamadan sonra "Planın sonu" çizgisi. */
export function PlanEnd() {
  return (
    <View style={s.endRow} accessible accessibilityLabel={tr.plan.planEnd}>
      <View style={s.endLine} />
      <Text style={s.endText}>{tr.plan.planEnd}</Text>
      <View style={s.endLine} />
    </View>
  );
}
