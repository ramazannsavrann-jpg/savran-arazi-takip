import { tr } from '@savran/i18n';
import { formatNumberTr, isVisitStale, visitAge, type VisitAge } from '@savran/shared';
import type { FieldVisitSummary } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BigButton } from './ui';

export function visitAgeText(age: VisitAge): string {
  if (age.kind === 'never') return tr.visits.never;
  if (age.kind === 'today') return tr.visits.today;
  if (age.kind === 'yesterday') return tr.visits.yesterday;
  return tr.visits.daysAgo(age.days);
}

/**
 * Ziyaret listesinde bir arazi: çiftçi, arazi · ürün · dekar, "12 gündür gidilmedi" (30 gün ve üstü /
 * hiç gidilmeyen kırmızı), son ziyareti yapan. Altta büyük "Ziyaret kaydet" (2 dokunuş: buton → Kaydet).
 */
export function VisitRow({
  item,
  showFarmer = true,
  onOpen,
  onRecord,
}: {
  item: FieldVisitSummary;
  showFarmer?: boolean;
  onOpen: () => void;
  onRecord: () => void;
}) {
  const age = visitAge(item.lastVisitAt);
  const stale = isVisitStale(age);
  const place = [
    item.fieldName,
    item.crop,
    item.areaDecare ? tr.fields.areaShort(formatNumberTr(item.areaDecare)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        onPress={onOpen}
        style={({ pressed }) => [{ gap: 4 }, pressed && { opacity: 0.7 }]}
      >
        {showFarmer ? <Text style={s.title}>{item.farmerName}</Text> : null}
        <Text style={showFarmer ? s.place : s.title}>{place}</Text>
        <Text style={[s.age, { color: stale ? '#B42318' : colors.text }]}>{visitAgeText(age)}</Text>
        {item.lastVisitorName ? <Text style={s.meta}>{tr.visits.lastBy(item.lastVisitorName)}</Text> : null}
      </Pressable>
      <BigButton variant="secondary" title={tr.visits.record} onPress={onRecord} />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 12,
  },
  title: { fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  place: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  age: { fontFamily, fontSize: 19, fontWeight: '800' },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
