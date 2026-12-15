import { tr } from '@savran/i18n';
import { formatTrDateOfTimestamp, formatTrTimeOfTimestamp, planFarmerLabel } from '@savran/shared';
import type { PlanListItem } from '@savran/supabase-client';
import { colors, fontFamily } from '@savran/theme';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Lead, ListCard } from './ListCard';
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
  mode: 'dealer' | 'cancelled' | 'farmer' | 'farmer_cancelled';
  showDate: boolean;
  onPress: () => void;
}) {
  const when = `${showDate ? `${formatTrDateOfTimestamp(plan.activityAt)} ` : ''}${formatTrTimeOfTimestamp(plan.activityAt)}`;
  const place = [plan.fieldName, plan.crop].filter(Boolean).join(' · ');
  const farmer = planFarmerLabel(plan, tr.plan.guest.label);
  // Çiftçinin İptal Edilenler'inde başlık bayi adı: kendi adı bir şey söylemiyordu, iki bayili çiftçi hangi
  // bayinin iptal ettiğini göremiyordu (müşteri gözüyle inceleme, 2026-12-15; KARARLAR 74).
  const farmerCancelled = mode === 'farmer_cancelled';
  const title = mode === 'farmer' ? place : farmerCancelled ? (plan.dealerName ?? place) : farmer;
  let line: string | null = null;
  if (mode === 'dealer') line = plan.authorName ? tr.plan.writtenBy(plan.authorName) : null;
  if (mode === 'cancelled' || farmerCancelled)
    line = tr.plan.cancelledList.line(
      formatTrDateOfTimestamp(plan.activityAt),
      formatTrTimeOfTimestamp(plan.activityAt),
      plan.cancelledByName,
    );
  if (mode === 'farmer') line = plan.dealerName;

  return (
    <ListCard
      onPress={onPress}
      lead={
        mode === 'farmer' || farmerCancelled ? (
          <Lead icon="leaf" tint={colors.blue} />
        ) : plan.farmerId ? (
          <Lead name={plan.farmerName} />
        ) : (
          <Lead icon="account" />
        )
      }
      title={title ?? ''}
      lines={[mode !== 'farmer' ? place : null, line]}
      right={mode !== 'cancelled' && !farmerCancelled ? <Text style={s.time}>{when}</Text> : null}
      footer={
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
          {mode === 'farmer' ? (
            plan.versionNo > 1 ? (
              <Text style={s.updated}>{tr.plan.mine.updated}</Text>
            ) : null
          ) : (
            <>
              <StatusPill flags={plan} cancelled={mode === 'cancelled' || farmerCancelled} />
              {plan.versionNo > 1 && mode === 'dealer' ? <Text style={s.meta}>{tr.plan.updated}</Text> : null}
            </>
          )}
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  time: { fontFamily, fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  meta: { fontFamily, fontSize: 14, color: colors.textSecondary },
  updated: { fontFamily, fontSize: 14, fontWeight: '800', color: colors.blue },
});
