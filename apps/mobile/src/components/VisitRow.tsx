import { tr } from '@savran/i18n';
import {
  DEFAULT_VISIT_SETTINGS,
  formatAreaNumber,
  textColorOn,
  visitAge,
  visitTone,
  type VisitAge,
  type VisitSettings,
} from '@savran/shared';
import type { FieldVisitSummary } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { CropBox } from './CropImage';
import { Icon } from './Icon';
import { Text } from '@/components/Text';

export function visitAgeText(age: VisitAge): string {
  if (age.kind === 'never') return tr.visits.never;
  if (age.kind === 'today') return tr.visits.today;
  if (age.kind === 'yesterday') return tr.visits.yesterday;
  return tr.visits.daysAgo(age.days);
}

/**
 * Ziyaret listesinde bir arazi: solda haritadaki renkle büyük gün sayısı ("30 gün", "Hiç gidilmedi", "Bugün gidildi"),
 * çiftçi, arazi · ürün · alan, son ziyareti yapan; sağda ürün resmi ve mavi ok. Dokununca arazi detayı.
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
  const color = settings.colors[visitTone(age, settings)];
  const onColor = textColorOn(color);
  const b = tr.visits.box;
  const days = age.kind === 'days' ? age.days : 1;
  const [big, small] =
    age.kind === 'never' ? b.never : age.kind === 'today' ? b.today : [String(days), b.days(days)];
  const place = [
    item.fieldName,
    item.crop,
    item.areaDecare ? tr.fields.areaShort(formatAreaNumber(item.areaDecare)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const title = showFarmer ? item.farmerName : place;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, showFarmer ? place : null, visitAgeText(age)].filter(Boolean).join(', ')}
      onPress={onOpen}
      style={({ pressed }) => [s.card, pressed && { backgroundColor: colors.blueSoft }]}
    >
      <View style={[s.days, { backgroundColor: color }]}>
        <Text
          style={[age.kind === 'days' || age.kind === 'yesterday' ? s.number : s.word, { color: onColor }]}
        >
          {big}
        </Text>
        <Text style={[s.unit, { color: onColor }]}>{small}</Text>
      </View>
      <View style={s.body}>
        <Text style={s.title} numberOfLines={2}>
          {title}
        </Text>
        {showFarmer ? <Text style={s.line}>{place}</Text> : null}
        {item.lastVisitorName ? <Text style={s.line}>{tr.visits.lastBy(item.lastVisitorName)}</Text> : null}
      </View>
      <CropBox crop={item.crop} size={38} style={{ width: 44, height: 44, backgroundColor: 'transparent' }} />
      <Icon name="chevron" size={22} color={colors.blue} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: sizes.radius,
    minHeight: 88,
    paddingRight: 8,
    ...shadow,
  },
  days: {
    alignSelf: 'stretch',
    width: 88,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderTopLeftRadius: sizes.radius,
    borderBottomLeftRadius: sizes.radius,
  },
  number: { fontFamily, fontSize: 32, fontWeight: '800', lineHeight: 38 },
  word: { fontFamily, fontSize: 21, fontWeight: '800', lineHeight: 28 },
  unit: { fontFamily, fontSize: 14, fontWeight: '700' },
  body: { flex: 1, paddingVertical: 12, paddingHorizontal: 12, gap: 3 },
  title: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  line: { fontFamily, fontSize: 15, color: colors.textSecondary },
});
