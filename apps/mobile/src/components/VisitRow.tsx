import { tr } from '@savran/i18n';
import { formatNumberTr, isVisitStale, visitAge, type VisitAge } from '@savran/shared';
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
 * Ziyaret listesinde bir arazi: çiftçi, arazi · ürün · dekar, "12 gündür gidilmedi" (seçilen gün — varsayılan 7 — ve üstü /
 * hiç gidilmeyen kırmızı), son ziyareti yapan. Dokununca arazi detayı. (Ziyaret = yeni plan yazılması.)
 */
export function VisitRow({
  item,
  showFarmer = true,
  staleDays,
  onOpen,
}: {
  item: FieldVisitSummary;
  showFarmer?: boolean;
  /** Kırmızı yazı eşiği (gün); verilmezse varsayılan (7). */
  staleDays?: number;
  onOpen: () => void;
}) {
  const age = visitAge(item.lastVisitAt);
  const stale = isVisitStale(age, staleDays);
  const place = [
    item.fieldName,
    item.crop,
    item.areaDecare ? tr.fields.areaShort(formatNumberTr(item.areaDecare)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <ListCard
      onPress={onOpen}
      lead={<Lead icon="pin" tint={stale ? '#B42318' : colors.blue} />}
      title={showFarmer ? item.farmerName : place}
      lines={[
        showFarmer ? place : null,
        <Text key="age" style={[s.age, { color: stale ? '#B42318' : colors.text }]}>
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
