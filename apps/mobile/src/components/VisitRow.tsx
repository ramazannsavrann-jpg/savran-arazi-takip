import { tr } from '@savran/i18n';
import {
  DEFAULT_VISIT_SETTINGS,
  formatAreaNumber,
  visitAge,
  visitTone,
  visitToneTextColor,
  type VisitAge,
  type VisitSettings,
} from '@savran/shared';
import type { FieldVisitSummary } from '@savran/supabase-client';
import { colors, fontFamily } from '@savran/theme';
import { StyleSheet } from 'react-native';
import { Lead, ListCard } from './ListCard';
import { Text } from '@/components/Text';

export function visitAgeText(age: VisitAge): string {
  if (age.kind === 'never') return tr.visits.never;
  if (age.kind === 'today') return tr.visits.today;
  if (age.kind === 'yesterday') return tr.visits.yesterday;
  return tr.visits.daysAgo(age.days);
}

/**
 * Ziyaret listesinde bir arazi: çiftçi, arazi · ürün · dekar, "12 gündür gidilmedi" (haritadaki renkle: yakın zamanda
 * normal yazı, sınırı aşan / uzun süredir / hiç gidilmeyen kendi renginde), son ziyareti yapan. Dokununca arazi detayı.
 */
export function VisitRow({
  item,
  showFarmer = true,
  settings = DEFAULT_VISIT_SETTINGS,
  onOpen,
}: {
  item: FieldVisitSummary;
  showFarmer?: boolean;
  /** Bayinin harita renk ayarı; verilmezse varsayılan. */
  settings?: VisitSettings;
  onOpen: () => void;
}) {
  const age = visitAge(item.lastVisitAt);
  const tone = visitTone(age, settings);
  const toneColor = tone === 'recent' ? null : visitToneTextColor(tone, settings);
  const place = [
    item.fieldName,
    item.crop,
    item.areaDecare ? tr.fields.areaShort(formatAreaNumber(item.areaDecare)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <ListCard
      onPress={onOpen}
      lead={<Lead icon="pin" tint={toneColor ?? colors.blue} />}
      title={showFarmer ? item.farmerName : place}
      lines={[
        showFarmer ? place : null,
        <Text key="age" style={[s.age, { color: toneColor ?? colors.text }]}>
          {visitAgeText(age)}
        </Text>,
        item.lastVisitorName ? tr.visits.lastBy(item.lastVisitorName) : null,
      ]}
    />
  );
}

const s = StyleSheet.create({
  age: { fontFamily, fontSize: 15, fontWeight: '700' },
});
