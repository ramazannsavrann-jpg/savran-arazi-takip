import { tr } from '@savran/i18n';
import { istanbulDayOf, istanbulToday } from '@savran/shared';
import { listPlans, type PlanListItem } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Notice } from '@/components/form';
import { PlanRow } from '@/components/PlanRow';
import { Body, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

type Kind = 'today' | 'sent_today' | 'drafts' | 'author';

/** Bir planın bugün (İstanbul) uygulamaya gönderildiği ya da WhatsApp'ta paylaşıldığı. */
function sentToday(p: PlanListItem, today: string) {
  return [p.sentAt, p.whatsappSharedAt].some((t) => !!t && istanbulDayOf(t) === today);
}

/**
 * Açılış ekranındaki sayılara dokununca açılan listeler (Ramazan, 2026-12-09): bugün yazılan, bugün gönderilen,
 * gönderilmeyi bekleyen, bir çalışanın bugün yazdıkları. Plana dokununca plan açılır.
 */
export default function FilteredPlans() {
  const { kind, name } = useLocalSearchParams<{ kind: Kind; name?: string }>();
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [plans, setPlans] = useState<PlanListItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (!dealerId) return;
    const today = istanbulToday();
    // Bekleyenler her günden olabilir; diğerleri bugünün listesinden süzülür.
    const day = kind === 'drafts' || kind === 'sent_today' ? null : today;
    listPlans(getSupabase(), { dealerId, day })
      .then((all) => {
        const list = all.filter((p) => {
          if (kind === 'drafts') return p.lockedAt === null;
          if (kind === 'sent_today') return sentToday(p, today);
          if (kind === 'author') return (p.authorName ?? tr.plan.deletedUser) === name;
          return true;
        });
        setPlans(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId, kind, name]);
  useFocusEffect(load);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  const t = tr.dashboard.filtered;
  const title =
    kind === 'author'
      ? t.author(name ?? '')
      : kind === 'sent_today'
        ? t.sent_today
        : kind === 'drafts'
          ? t.drafts
          : t.today;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={membership.dealerName}
        title={title}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
      />
      <FlatList
        data={plans ?? []}
        keyExtractor={(p) => p.planId}
        ListHeaderComponent={failed ? <Notice kind="error">{tr.plan.errors.network}</Notice> : undefined}
        ListEmptyComponent={plans ? <Body>{t.empty}</Body> : undefined}
        renderItem={({ item }) => (
          <PlanRow
            plan={item}
            mode="dealer"
            showDate={kind === 'drafts' || kind === 'sent_today'}
            onPress={() => router.push({ pathname: '/plans/[id]', params: { id: item.planId } })}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 10, paddingBottom: 40 }}
      />
    </View>
  );
}
