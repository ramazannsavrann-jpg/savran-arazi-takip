import { lang, tr } from '@savran/i18n';
import {
  managesDealer,
  daysBetween,
  formatDateTr,
  formatTry,
  isSubscriptionReadOnly,
  isUnlimitedFree,
  legalUrl,
  subscriptionView,
} from '@savran/shared';
import { listSubscriptionPeriods, type SubscriptionPeriod } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { FormScreen, Notice, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useDealerStatus } from '@/lib/dealer-status';
import { goBack } from '@/lib/back';
import { DEVICE_STORE, useStore } from '@/lib/store';
import type { StoreHook } from '@/lib/store-types';
import { getSupabase } from '@/lib/supabase';
import { isWritePath } from '@/lib/write-paths';

/**
 * Abonelik (KARARLAR 90, 101): bayinin durumu (herkes), paketler ve "geri yükle" (yalnız sahip), dönem geçmişi (sahip; RLS).
 * Fiyatı mağaza verir. Ödemeyi sunucu doğrular; durum Realtime ile kendiliğinden yenilenir.
 */
export default function DealerSubscriptionScreen() {
  const { session, membership } = useMyDealer();
  const { subscription, refresh } = useDealerStatus();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const owner = managesDealer(membership?.role);
  const dealerId = membership?.dealerId;
  const [periods, setPeriods] = useState<SubscriptionPeriod[] | null>(null);

  useEffect(() => {
    if (!owner || !dealerId) return;
    listSubscriptionPeriods(getSupabase(), dealerId)
      .then(setPeriods)
      .catch(() => setPeriods([]));
  }, [owner, dealerId, subscription]);

  const store = useStore(dealerId, owner, refresh);
  // Yazma ekranından gelindiyse abonelik açılınca kaldığı yere döner.
  const open = !!subscription && !isSubscriptionReadOnly(subscription);
  const wasClosed = useRef(false);
  useEffect(() => {
    if (!subscription) return;
    if (!open) wasClosed.current = true;
    else if (wasClosed.current && returnTo && isWritePath(returnTo.split('?')[0]!))
      router.replace(returnTo as Href);
  }, [subscription, open, returnTo]);

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership) return <Redirect href="/dealer-pending" />;

  const t = tr.subscription;
  const view = subscription ? subscriptionView(subscription) : null;
  const unlimited = view?.state === 'active' && isUnlimitedFree(view.kind, view.daysLeft);
  const own = subscription?.store ?? null;
  const freeUntil = subscription?.trialEndsOn ?? null;
  // Süren mağaza aboneliği varken ikinci kez satılmaz; değişiklik ve iptal mağazadan yapılır.
  const selling = owner && !unlimited && !own;

  return (
    <FormScreen onBack={goBack} label={membership.dealerName} title={t.title}>
      {store.message ? (
        <Notice kind={store.message.kind}>
          {store.message.kind === 'error' ? t.errors[store.message.text] : t[store.message.text]}
        </Notice>
      ) : null}
      {view?.state === 'active' ? (
        <View style={s.card}>
          <Text style={s.big}>
            {unlimited ? t.unlimited : t.active(t.kinds[view.kind], formatDateTr(view.endsOn))}
          </Text>
          {subscription?.enforced && !unlimited ? (
            <Text style={s.meta}>{t.daysLeft(view.daysLeft)}</Text>
          ) : null}
          {own ? <Text style={s.meta}>{own.autoRenew ? t.storeRenews : t.storeEnds}</Text> : null}
        </View>
      ) : null}
      {view?.state === 'trial' ? (
        <View style={s.card}>
          <Text style={s.big}>{t.trial(formatDateTr(view.endsOn))}</Text>
          <Text style={s.meta}>{t.daysLeft(view.daysLeft)}</Text>
        </View>
      ) : null}
      {view?.state === 'expired' ? (
        <>
          {!owner ? (
            <Notice kind="error">{t.ownerOnly}</Notice>
          ) : returnTo ? (
            <Notice kind="info">{t.writeNeedsPlan}</Notice>
          ) : (
            <Notice kind="error">{t.expired}</Notice>
          )}
          {view.lastEndsOn ? <Text style={s.meta}>{t.lastEnded(formatDateTr(view.lastEndsOn))}</Text> : null}
          {view.nextStartsOn ? (
            <Text style={s.meta}>{t.nextStarts(formatDateTr(view.nextStartsOn))}</Text>
          ) : null}
        </>
      ) : null}
      {view?.state === 'not_enforced' ? (
        <Notice kind="info">
          {freeUntil ? (owner ? t.freeUntil : t.freeUntilStaff)(formatDateTr(freeUntil)) : t.notEnforced}
        </Notice>
      ) : null}

      {owner && own ? (
        own.store === DEVICE_STORE ? (
          <BigButton variant="secondary" title={t.manage} onPress={store.manage} />
        ) : (
          <Text style={s.meta}>{t.manageElsewhere}</Text>
        )
      ) : null}
      {selling ? (
        <Plans store={store} startsNow={view?.state === 'not_enforced' || view?.state === 'trial'} />
      ) : null}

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

function Plans({ store, startsNow }: { store: StoreHook; startsNow: boolean }) {
  const t = tr.subscription;
  if (store.state === 'web') return <Notice kind="info">{t.webOnly}</Notice>;
  if (store.state === 'update') return <Notice kind="info">{t.updateNeeded}</Notice>;
  return (
    <View style={{ gap: 14 }}>
      <Text style={s.heading} accessibilityRole="header">
        {t.choose}
      </Text>
      {t.includes.map((x) => (
        <Text key={x} style={s.item}>{`✓ ${x}`}</Text>
      ))}
      <Text style={s.meta}>{t.covers}</Text>
      {startsNow ? <Text style={s.meta}>{t.startsNow}</Text> : null}
      {store.state === 'loading' ? <Text style={s.meta}>{t.loadingPlans}</Text> : null}
      {store.state === 'failed' ? (
        <>
          <Notice kind="error">{t.plansFailed}</Notice>
          <BigButton variant="secondary" title={tr.common.tryAgain} onPress={store.reload} />
        </>
      ) : null}
      {store.plans.map((p) => (
        <View key={p.id} style={s.card}>
          <View style={s.planHead}>
            <Text style={s.name}>{t.kinds[p.kind]}</Text>
            {p.saving ? (
              <Text style={s.offer}>
                {'freeMonths' in p.saving
                  ? t.freeMonths(p.saving.freeMonths)
                  : t.percentOff(p.saving.percent)}
              </Text>
            ) : null}
          </View>
          <Text style={s.price}>{p.price}</Text>
          <Text style={s.meta}>{t.perKind[p.kind]}</Text>
          <BigButton
            title={t.buy(t.kinds[p.kind])}
            onPress={() => store.buy(p.id)}
            busy={store.busy === p.id}
            disabled={store.busy !== null}
            style={{ marginTop: 8 }}
          />
        </View>
      ))}
      <Text style={s.meta}>{t.renewNote}</Text>
      <BigButton
        variant="secondary"
        title={t.restore}
        onPress={store.restore}
        busy={store.busy === 'restore'}
        disabled={store.busy !== null || store.state === 'loading'}
      />
      <View style={s.links}>
        <TextLink title={t.terms} onPress={() => void openBrowserAsync(legalUrl('terms', lang()))} />
        <TextLink title={t.privacy} onPress={() => void openBrowserAsync(legalUrl('privacy', lang()))} />
      </View>
    </View>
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
  item: { fontFamily, fontSize: 17, fontWeight: '600', color: colors.text },
  planHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  offer: {
    fontFamily,
    fontSize: 15,
    fontWeight: '800',
    color: colors.okText,
    backgroundColor: '#E8F6EE',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  price: { fontFamily, fontSize: 28, fontWeight: '800', color: colors.navy },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20 },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
