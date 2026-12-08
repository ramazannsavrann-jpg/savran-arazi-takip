import { tr } from '@savran/i18n';
import { formatTrDateOfTimestamp, formatTrTimeOfTimestamp } from '@savran/shared';
import type { PlanListItem } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { StatusPill } from './PlanView';

/**
 * Planlar listesinde bir satır: çiftçi, arazi · ürün, yazan, saat (veya tarih + saat), durum.
 * mode: dealer (Planlar), cancelled (İptal Edilenler), farmer (Planlarım).
 */
export function PlanRow({
  plan,
  mode,
  showDate,
  onPress,
}: {
  plan: PlanListItem;
  mode: 'dealer' | 'cancelled' | 'farmer';
  showDate: boolean;
  onPress: () => void;
}) {
  const when = `${showDate ? `${formatTrDateOfTimestamp(plan.activityAt)} ` : ''}${formatTrTimeOfTimestamp(plan.activityAt)}`;
  const place = [plan.fieldName, plan.crop].filter(Boolean).join(' · ');
  const title = mode === 'farmer' ? place : plan.farmerName;
  let line: string | null = null;
  if (mode === 'dealer') line = plan.authorName ? tr.plan.writtenBy(plan.authorName) : null;
  if (mode === 'cancelled')
    line = tr.plan.cancelledList.line(
      formatTrDateOfTimestamp(plan.activityAt),
      formatTrTimeOfTimestamp(plan.activityAt),
      plan.cancelledByName,
    );
  if (mode === 'farmer') line = plan.dealerName;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}
    >
      <View style={s.top}>
        <Text style={s.title} numberOfLines={2}>
          {title}
        </Text>
        {mode !== 'cancelled' ? <Text style={s.time}>{when}</Text> : null}
      </View>
      {mode !== 'farmer' && place ? <Text style={s.place}>{place}</Text> : null}
      {line ? <Text style={s.meta}>{line}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {mode === 'farmer' ? (
          plan.versionNo > 1 ? (
            <Text style={s.updated}>{tr.plan.mine.updated}</Text>
          ) : null
        ) : (
          <>
            <StatusPill flags={plan} cancelled={mode === 'cancelled'} />
            {plan.versionNo > 1 && mode !== 'cancelled' ? (
              <Text style={s.meta}>{tr.plan.updated}</Text>
            ) : null}
          </>
        )}
      </View>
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
    gap: 6,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { flex: 1, fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  time: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.navy },
  place: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  updated: { fontFamily, fontSize: 16, fontWeight: '800', color: colors.blue },
});
