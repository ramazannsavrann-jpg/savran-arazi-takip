import { tr } from '@savran/i18n';
import { formatNumberTr, isVisitStale, visitAge, type VisitAge } from '@savran/shared';
import type { FieldVisitSummary } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet } from 'react-native';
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
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}
    >
      {showFarmer ? <Text style={s.title}>{item.farmerName}</Text> : null}
      <Text style={showFarmer ? s.place : s.title}>{place}</Text>
      <Text style={[s.age, { color: stale ? '#B42318' : colors.text }]}>{visitAgeText(age)}</Text>
      {item.lastVisitorName ? <Text style={s.meta}>{tr.visits.lastBy(item.lastVisitorName)}</Text> : null}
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
  },
  title: { fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  place: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  age: { fontFamily, fontSize: 19, fontWeight: '800' },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
