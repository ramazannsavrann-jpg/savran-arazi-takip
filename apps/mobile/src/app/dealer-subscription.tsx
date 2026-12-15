import { tr } from '@savran/i18n';
import { daysBetween, formatDateTr, formatTry, isUnlimitedFree, subscriptionView } from '@savran/shared';
import { listSubscriptionPeriods, type SubscriptionPeriod } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { FormScreen, Notice } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { useDealerStatus } from '@/lib/dealer-status';
import { getSupabase } from '@/lib/supabase';

/**
 * Abonelik (Faz 15): bayinin durumu (sahip + çalışan); dönem geçmişi ve tutar yalnız sahibe (RLS).
 * Süresi biten bayiye iletişim/yenileme bilgisi yazılmaz (Ramazan, 2026-12-08).
 */
export default function DealerSubscriptionScreen() {
  const { session, membership } = useMyDealer();
  const { subscription } = useDealerStatus();
  const owner = membership?.role === 'owner';
  const dealerId = membership?.dealerId;
  const [periods, setPeriods] = useState<SubscriptionPeriod[] | null>(null);

  useEffect(() => {
    if (!owner || !dealerId) return;
    listSubscriptionPeriods(getSupabase(), dealerId)
      .then(setPeriods)
      .catch(() => setPeriods([]));
  }, [owner, dealerId, subscription]);

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership) return <Redirect href="/dealer-pending" />;

  const t = tr.subscription;
  const view = subscription ? subscriptionView(subscription) : null;
  const unlimited = view?.state === 'active' && isUnlimitedFree(view.kind, view.daysLeft);

  return (
    <FormScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
      label={membership.dealerName}
      title={t.title}
    >
      {view?.state === 'active' ? (
        <View style={s.card} accessible>
          <Text style={s.big}>
            {unlimited ? t.unlimited : t.active(t.kinds[view.kind], formatDateTr(view.endsOn))}
          </Text>
          {subscription?.enforced && !unlimited ? (
            <Text style={s.meta}>{t.daysLeft(view.daysLeft)}</Text>
          ) : null}
        </View>
      ) : null}
      {view?.state === 'expired' ? (
        <>
          <Notice kind="error">{t.expired}</Notice>
          {view.lastEndsOn ? <Text style={s.meta}>{t.lastEnded(formatDateTr(view.lastEndsOn))}</Text> : null}
          {view.nextStartsOn ? (
            <Text style={s.meta}>{t.nextStarts(formatDateTr(view.nextStartsOn))}</Text>
          ) : null}
        </>
      ) : null}
      {view?.state === 'not_enforced' ? <Notice kind="info">{t.notEnforced}</Notice> : null}

      {owner ? (
        <>
          <Text style={s.heading} accessibilityRole="header">
            {t.history}
          </Text>
          {periods && periods.length === 0 ? <Text style={s.meta}>{t.noHistory}</Text> : null}
          {(periods ?? []).map((p) => (
            <View key={p.id} style={s.card}>
              <Text style={s.name}>{t.kinds[p.kind]}</Text>
              <Text style={s.meta}>
                {isUnlimitedFree(p.kind, daysBetween(p.startsOn, p.endsOn))
                  ? formatDateTr(p.startsOn)
                  : t.period(formatDateTr(p.startsOn), formatDateTr(p.endsOn))}
              </Text>
              {p.amountTry !== null ? <Text style={s.meta}>{t.amount(formatTry(p.amountTry))}</Text> : null}
            </View>
          ))}
        </>
      ) : null}
    </FormScreen>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
  },
  big: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  heading: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 8 },
  name: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
