import { tr } from '@savran/i18n';
import { dayOfTimestamp, formatAreaNumber, formatTrDate, visitAge } from '@savran/shared';
import { getPlanDetail, type PlanDetail, type PlanListItem } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useRetryWhile } from '@/lib/retry';
import { getSupabase } from '@/lib/supabase';
import { CropBox } from './CropImage';
import { Notice, TextLink } from './form';
import { Icon } from './Icon';
import { MultiStageAlert, PlanTimeline } from './PlanView';

/**
 * Çiftçi → Planlarım: bir arazinin en yeni planı. En yeni gönderilen açık gelir; diğerleri başlığa dokununca
 * yerinde açılır ("Aç" / "Kapat"). Plan içeriği yalnız açılınca okunur.
 */
export function FarmerPlanCard({
  plan,
  open,
  onToggle,
}: {
  plan: PlanListItem;
  open: boolean;
  onToggle: () => void;
}) {
  const [detail, setDetail] = useState<PlanDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    getPlanDetail(getSupabase(), plan.planId)
      .then((d) => {
        setDetail(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [plan.planId]);
  // Plan güncellenince (yeni sürüm) açık kart kendini yeniler.
  useEffect(() => {
    if (open) load();
  }, [open, load, plan.versionId, plan.activityAt]);
  useRetryWhile(open && failed, load);

  const age = visitAge(plan.activityAt);
  const days = age.kind === 'days' ? age.days : age.kind === 'yesterday' ? 1 : 0;
  const t = tr.plan.mine;
  const title = plan.fieldName ?? plan.crop ?? tr.plan.title;
  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}. ${t.sentAgo(days)}. ${open ? t.close : t.open}`}
        onPress={onToggle}
        style={({ pressed }) => [s.head, pressed && { backgroundColor: colors.blueSoft }]}
      >
        <CropBox crop={plan.crop} size={56} style={s.crop} />
        <View style={s.headText}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.meta}>
            {[plan.crop, detail?.areaDecare ? tr.fields.areaShort(formatAreaNumber(detail.areaDecare)) : null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Text style={s.when}>{t.sentAgo(days)}</Text>
          <Text style={s.meta}>
            {[plan.dealerName, formatTrDate(dayOfTimestamp(plan.activityAt))].filter(Boolean).join(' · ')}
          </Text>
          {plan.versionNo > 1 ? <Text style={s.updated}>{t.updated}</Text> : null}
          <Text style={s.toggle}>{open ? t.close : t.open}</Text>
        </View>
        <View style={[s.arrow, { transform: [{ rotate: open ? '-90deg' : '90deg' }] }]}>
          <Icon name="chevron" size={26} color={colors.blue} />
        </View>
      </Pressable>
      {open ? (
        <View style={s.body}>
          {detail ? (
            <>
              <MultiStageAlert count={detail.stages.length} />
              <PlanTimeline stages={detail.stages} note={detail.version.note} />
              {plan.versionNo > 1 ? (
                <TextLink
                  title={t.earlier}
                  onPress={() => router.push({ pathname: '/plans/[id]', params: { id: plan.planId } })}
                />
              ) : null}
            </>
          ) : failed ? (
            <Notice kind="error">{tr.plan.errors.network}</Notice>
          ) : (
            <ActivityIndicator size="large" color={colors.blue} style={{ marginVertical: 24 }} />
          )}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: sizes.radiusLg, overflow: 'hidden', ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 100 },
  crop: { width: 76, alignSelf: 'stretch' },
  headText: { flex: 1, gap: 2, paddingVertical: 12, paddingLeft: 12 },
  title: { fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  meta: { fontFamily, fontSize: 15, color: colors.textSecondary },
  when: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.text },
  updated: { fontFamily, fontSize: 15, fontWeight: '800', color: colors.blue },
  toggle: { fontFamily, fontSize: 17, fontWeight: '800', color: colors.blue, marginTop: 2 },
  arrow: { width: 40, alignItems: 'center' },
  body: { padding: 14, gap: 14, borderTopWidth: 1, borderTopColor: colors.line },
});
