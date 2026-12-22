import { tr } from '@savran/i18n';
import { amountPerDecareParts, planStatus, type AmountUnit, type VersionFlags } from '@savran/shared';
import { colors, fontFamily, shadow, sizes, stageColor, typography } from '@savran/theme';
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
 * Sulama adımı (KARARLAR 56): "1. Sulama" başlığı (her sulama ayrı renk; numara ayrıca yazılmaz), sağda bir kez
 * "dekar başına"; altında beyaz kartta gübre adı ve büyük miktar ("2 KG"). Formül gösterilmez. Toplam miktar YOK.
 */
export function StageCard({
  stageNo,
  lines,
  empty,
  footer,
  perDecare,
}: {
  stageNo: number;
  lines: StageLine[];
  empty?: string;
  footer?: ReactNode;
  /** "dekar başına" başlıkta görünsün mü (verilmezse: satır varsa). Plan yazmada gübre varsa true. */
  perDecare?: boolean;
}) {
  const col = stageColor(stageNo);
  return (
    <View style={{ gap: 8 }}>
      <View style={s.stepHead}>
        <Text style={[s.stepTitle, { color: col }]} accessibilityRole="header">
          {tr.plan.stage(stageNo)}
        </Text>
        {(perDecare ?? lines.length > 0) ? <Text style={s.stepNote}>{tr.plan.perDecareStrip}</Text> : null}
      </View>
      <View style={[s.card, { borderLeftWidth: 4, borderLeftColor: col }]}>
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
          ? { backgroundColor: '#FEE4E2' }
          : draft
            ? { backgroundColor: '#FFEFD5' }
            : { backgroundColor: colors.blueSoft },
      ]}
    >
      <Text style={[s.pillText, { color: cancelled ? '#912018' : draft ? '#93370D' : '#1557B0' }]}>
        {text}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    overflow: 'hidden',
  },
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
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillText: { fontFamily, fontSize: 13, fontWeight: '700' },
  alert: {
    backgroundColor: '#FFF4ED',
    borderWidth: 1.5,
    borderColor: '#FDBA8C',
    borderRadius: sizes.radius,
    padding: 14,
  },
  alertText: { fontFamily, fontSize: 17, fontWeight: '800', color: colors.alert, lineHeight: 24 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepTitle: { flex: 1, fontFamily, fontSize: 19, fontWeight: '800' },
  stepNote: { fontFamily, fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  tStage: { borderLeftWidth: 5, paddingLeft: 14 },
  tHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34, flexWrap: 'wrap' },
  tRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 6 },
  note: {
    marginTop: 14,
    padding: 14,
    gap: 2,
    borderRadius: 14,
    backgroundColor: '#FFF4DB',
    borderWidth: 1,
    borderColor: '#F0D79A',
  },
  noteTitle: { fontFamily, fontSize: 15, fontWeight: '800', color: '#6B4A00' },
  noteText: { fontFamily, fontSize: 18, lineHeight: 25, color: colors.text },
  endRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  endLine: { flex: 1, height: 1, backgroundColor: colors.border },
  endText: { fontFamily, fontSize: 15, fontWeight: '600', color: colors.textSecondary },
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

/**
 * Planı okuma görünümü: her sulamanın solunda kendi renginde çizgi, altında sarı not kutusu.
 * Bayinin plan ayrıntısı ve çiftçinin Planlarım kartı aynı görünümü kullanır.
 */
export function PlanTimeline({
  stages,
  note,
}: {
  stages: {
    id: string;
    stageNo: number;
    items: { id: string; productName: string; brand: string | null; dose: number; unit: AmountUnit }[];
  }[];
  note?: string | null;
}) {
  return (
    <View>
      {stages.map((st, i) => {
        const col = stageColor(st.stageNo);
        const last = i === stages.length - 1;
        return (
          <View key={st.id} style={[s.tStage, { borderLeftColor: col, marginBottom: last ? 0 : 18 }]}>
            <View style={s.tHead}>
              <Text style={[s.stepTitle, { color: col }]} accessibilityRole="header">
                {tr.plan.stage(st.stageNo)}
              </Text>
              <Text style={s.stepNote}>{tr.plan.perDecareStrip}</Text>
            </View>
            {st.items.map((it, k) => {
              const amount = amountPerDecareParts(it.dose, it.unit);
              return (
                <View
                  key={it.id}
                  style={[s.tRow, k > 0 && s.rowDivider]}
                  accessible
                  accessibilityLabel={`${it.productName}, ${amount.main}${amount.suffix}`}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{it.productName}</Text>
                    {it.brand ? <Text style={s.meta}>{it.brand}</Text> : null}
                  </View>
                  <Text style={s.amount}>{amount.main}</Text>
                </View>
              );
            })}
          </View>
        );
      })}
      {note ? (
        <View style={s.note}>
          <Text style={s.noteTitle}>{tr.plan.note}</Text>
          <Text style={s.noteText}>{note}</Text>
        </View>
      ) : null}
    </View>
  );
}
