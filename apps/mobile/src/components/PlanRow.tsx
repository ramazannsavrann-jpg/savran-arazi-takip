import { tr } from '@savran/i18n';
import {
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  planFarmerLabel,
  planStatus,
} from '@savran/shared';
import type { PlanListItem } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { CropBox } from './CropImage';
import { Icon } from './Icon';
import { statusText } from './PlanView';

/**
 * Planlar listesinde bir satır: solda ürün resmi, çiftçi, arazi · ürün, durum, yazan, saat; sağda mavi ok.
 * Gönderilmemiş plan sarı zeminli. mode: dealer (Planlar), cancelled (İptal Edilenler), farmer (Eski planlar).
 */
export function PlanRow({
  plan,
  mode,
  showDate,
  onPress,
}: {
  plan: PlanListItem;
  mode: 'dealer' | 'cancelled' | 'farmer' | 'farmer_cancelled';
  showDate: boolean;
  onPress: () => void;
}) {
  const when = `${showDate ? `${formatTrDateOfTimestamp(plan.activityAt)} ` : ''}${formatTrTimeOfTimestamp(plan.activityAt)}`;
  const place = [plan.fieldName, plan.crop].filter(Boolean).join(' · ');
  // Çiftçinin İptal Edilenler'inde başlık bayi adı (KARARLAR 74).
  const farmerCancelled = mode === 'farmer_cancelled';
  const isCancelled = mode === 'cancelled' || farmerCancelled;
  const title =
    mode === 'farmer'
      ? place
      : farmerCancelled
        ? (plan.dealerName ?? place)
        : planFarmerLabel(plan, tr.plan.guest.label);
  const draft = !isCancelled && mode === 'dealer' && planStatus(plan) === 'draft';
  const status = isCancelled ? tr.plan.status.cancelled : mode === 'farmer' ? null : statusText(plan);
  const line = isCancelled
    ? tr.plan.cancelledList.line(
        formatTrDateOfTimestamp(plan.activityAt),
        formatTrTimeOfTimestamp(plan.activityAt),
        plan.cancelledByName,
      )
    : mode === 'farmer'
      ? plan.dealerName
      : tr.plan.writtenBy(plan.authorName ?? tr.plan.deletedUser);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        s.card,
        draft && { backgroundColor: '#FFF4DB' },
        pressed && { backgroundColor: colors.blueSoft },
      ]}
    >
      <CropBox crop={plan.crop} style={s.crop} />
      <View style={s.body}>
        <View style={s.top}>
          <Text style={s.title} numberOfLines={2}>
            {title}
          </Text>
          {isCancelled ? null : <Text style={s.time}>{when}</Text>}
        </View>
        {mode === 'farmer' ? null : <Text style={s.line}>{place}</Text>}
        {status ? (
          <Text style={[s.status, { color: isCancelled ? colors.noText : draft ? '#8A4B00' : '#1557B0' }]}>
            {plan.versionNo > 1 && mode === 'dealer' ? `${status} · ${tr.plan.updated}` : status}
          </Text>
        ) : null}
        {line ? <Text style={s.line}>{line}</Text> : null}
        {mode === 'farmer' && plan.versionNo > 1 ? (
          <Text style={[s.status, { color: colors.blue }]}>{tr.plan.mine.updated}</Text>
        ) : null}
      </View>
      <View style={s.arrow}>
        <Icon name="chevron" size={22} color={colors.blue} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: sizes.radius,
    minHeight: 96,
    ...shadow,
  },
  crop: { width: 72, borderTopLeftRadius: sizes.radius, borderBottomLeftRadius: sizes.radius },
  body: { flex: 1, paddingVertical: 12, paddingLeft: 12, gap: 3, justifyContent: 'center' },
  top: { flexDirection: 'row', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' },
  title: { flexGrow: 1, flexShrink: 1, fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  time: { fontFamily, fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  line: { fontFamily, fontSize: 15, color: colors.textSecondary },
  status: { fontFamily, fontSize: 16, fontWeight: '700' },
  arrow: { justifyContent: 'center', paddingHorizontal: 8 },
});
