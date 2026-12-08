import { tr } from '@savran/i18n';
import { istanbulToday } from '@savran/shared';
import { getDealerDashboard, listPlans, type DealerDashboard } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';
import { BigButton } from './ui';

/** Ziyaret uyarısının varsayılan gün sayısı (seracılık — Ramazan, 2026-12-09). */
export const DEFAULT_STALE_DAYS = 7;

type Summary = { dashboard: DealerDashboard; authors: { name: string; count: number }[] };

/**
 * Bayi açılış ekranı (Gübreleme Planlaması) özeti: sayılar sunucudan (dealer_dashboard), çalışanların bugünkü
 * plan sayısı bugünün plan listesinden. Başka cihazda yazılan plan yenilemeden yansır.
 */
export function useDealerSummary(dealerId: string | undefined) {
  const [data, setData] = useState<Summary | null>(null);
  const load = useCallback(() => {
    if (!dealerId) return;
    const supabase = getSupabase();
    Promise.all([
      getDealerDashboard(supabase, dealerId, DEFAULT_STALE_DAYS),
      listPlans(supabase, { dealerId, day: istanbulToday() }),
    ])
      .then(([dashboard, today]) => {
        const counts = new Map<string, number>();
        for (const p of today) {
          const n = p.authorName ?? '—';
          counts.set(n, (counts.get(n) ?? 0) + 1);
        }
        const authors = [...counts].map(([name, count]) => ({ name, count }));
        authors.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr'));
        setData({ dashboard, authors });
      })
      .catch(() => {
        // Özet yüklenemezse liste yine çalışır; sayılar "–" kalır.
      });
  }, [dealerId]);
  useFocusEffect(load);
  useLiveTables(
    dealerId ? `ozet-${dealerId}` : undefined,
    [
      { table: 'fertilization_plans', filter: `dealer_id=eq.${dealerId}` },
      { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
      { table: 'farmers', filter: `dealer_id=eq.${dealerId}` },
      { table: 'farmer_links', filter: `dealer_id=eq.${dealerId}` },
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
    ],
    load,
  );
  return data;
}

const open = (kind: string, name?: string) =>
  router.push({ pathname: '/plans/filtered', params: name ? { kind, name } : { kind } });

/** Üst kısım: Yeni gübreleme planı + bugünün sayıları (dokununca liste) + çalışanlar · bugün. */
export function DealerSummaryTop({ data }: { data: Summary | null }) {
  const t = tr.dashboard;
  const d = data?.dashboard;
  return (
    <View style={{ gap: 12 }}>
      <BigButton
        title={tr.plan.newPlan}
        hint={tr.plan.newPlanHint}
        onPress={() => router.push('/plans/pick-field')}
      />
      <View style={s.row}>
        <Stat value={d?.plansToday} label={t.plansToday} onPress={() => open('today')} />
        <Stat value={d?.sentToday} label={t.sentToday} onPress={() => open('sent_today')} />
        <Stat
          value={d?.drafts}
          label={t.drafts}
          warn={!!d && d.drafts > 0}
          onPress={() => open('drafts')}
        />
      </View>
      {data && data.authors.length > 0 ? (
        <Card title={t.authorsTitle}>
          {data.authors.map((a, i) => (
            <Pressable
              key={a.name}
              accessibilityRole="button"
              accessibilityLabel={`${a.name}: ${t.authorPlans(a.count)}`}
              onPress={() => open('author', a.name)}
              style={({ pressed }) => [s.line, i > 0 && s.lineDivider, pressed && { opacity: 0.7 }]}
            >
              <Text style={s.lineName}>{a.name}</Text>
              <Text style={s.lineValue}>{t.authorPlans(a.count)} ›</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

/** Alt kısım: çiftçi / uygulamada / 7+ gün gidilmeyen (dokununca ilgili liste). */
export function DealerSummaryBottom({ data }: { data: Summary | null }) {
  const t = tr.dashboard;
  const d = data?.dashboard;
  return (
    <View style={[s.row, { marginTop: 16 }]}>
      <Stat value={d?.farmers} label={t.farmers} onPress={() => router.push('/dealer/farmers')} />
      <Stat
        value={d?.linkedFarmers}
        label={t.linked}
        onPress={() => router.push({ pathname: '/dealer/farmers', params: { filter: 'linked' } })}
      />
      <Stat
        value={d ? d.staleFields + d.neverVisited : undefined}
        label={t.stale(DEFAULT_STALE_DAYS)}
        warn={!!d && d.staleFields + d.neverVisited > 0}
        onPress={() => router.push({ pathname: '/dealer/visits', params: { filter: 'stale' } })}
      />
    </View>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      <Text style={s.cardTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Stat({
  value,
  label,
  warn = false,
  onPress,
}: {
  value: number | undefined;
  label: string;
  warn?: boolean;
  onPress: () => void;
}) {
  const shown = value === undefined ? '–' : String(value);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      onPress={onPress}
      style={({ pressed }) => [s.stat, warn && s.statWarn, pressed && { opacity: 0.8 }]}
    >
      <Text style={[s.value, warn && { color: colors.warnText }]}>{shown}</Text>
      <Text style={s.label}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    minHeight: 84,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: sizes.radius,
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  statWarn: { borderColor: colors.warnLine, backgroundColor: colors.warnBg },
  value: { fontFamily, fontSize: 28, fontWeight: '800', color: colors.navy },
  label: { fontFamily, fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: sizes.radius,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  cardTitle: { fontFamily, fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: 2 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: sizes.minTouch,
  },
  lineDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  lineName: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.text },
  lineValue: { fontFamily, fontSize: 16, fontWeight: '800', color: colors.navy },
});
