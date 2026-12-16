import { tr } from '@savran/i18n';
import { istanbulToday } from '@savran/shared';
import {
  getDealerDashboard,
  getVisitSettings,
  listPlans,
  type DealerDashboard,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { BigButton } from '@/components/ui';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';

/** Ziyaret uyarısının varsayılan gün sayısı (seracılık — Ramazan, 2026-12-09); bayinin harita ayarı yoksa. */
export const DEFAULT_STALE_DAYS = 7;

type Summary = {
  dashboard: DealerDashboard;
  authors: { name: string; count: number }[];
  /** "Sınırı aşan" başlangıç günü = harita ayarındaki "yakın zamanda" sınırı + 1. */
  staleDays: number;
};

/**
 * Bayi açılış ekranı (Gübreleme Planlaması) özeti: sayılar sunucudan (dealer_dashboard), çalışanların bugünkü
 * plan sayısı bugünün plan listesinden. Başka cihazda yazılan plan yenilemeden yansır.
 */
export function useDealerSummary(dealerId: string | undefined) {
  const [data, setData] = useState<Summary | null>(null);
  const lastStaleDays = useRef(DEFAULT_STALE_DAYS);
  const load = useCallback(() => {
    if (!dealerId) return;
    const supabase = getSupabase();
    // Üç istek birlikte gider: sayılar son bilinen gün sınırıyla istenir, bayinin ayarı farklı çıkarsa
    // doğru sınırla yeniden istenir (ekrana yalnız doğru sayı yazılır).
    const guess = lastStaleDays.current;
    const early = getDealerDashboard(supabase, dealerId, guess);
    early.catch(() => undefined);
    const counts = getVisitSettings(supabase, dealerId)
      .then((v) => v.recentDays + 1)
      .catch(() => DEFAULT_STALE_DAYS)
      .then(async (staleDays) => {
        lastStaleDays.current = staleDays;
        const dashboard = await (staleDays === guess
          ? early
          : getDealerDashboard(supabase, dealerId, staleDays));
        return { dashboard, staleDays };
      });
    Promise.all([counts, listPlans(supabase, { dealerId, day: istanbulToday() })])
      .then(([{ dashboard, staleDays }, today]) => {
        const perAuthor = new Map<string, number>();
        for (const p of today) {
          const n = p.authorName ?? tr.plan.deletedUser;
          perAuthor.set(n, (perAuthor.get(n) ?? 0) + 1);
        }
        const authors = [...perAuthor].map(([name, count]) => ({ name, count }));
        authors.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr'));
        setData({ dashboard, authors, staleDays });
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
      { table: 'dealers', filter: `id=eq.${dealerId}` },
    ],
    load,
  );
  return data;
}

const open = (kind: string, name?: string) =>
  router.push({ pathname: '/plans/filtered', params: name ? { kind, name } : { kind } });

/** Üst kısım (yeni plan alt çubuğun ortasında): bugünün sayıları (dokununca liste) + çalışanlar · bugün. */
export function DealerSummaryTop({ data }: { data: Summary | null }) {
  const t = tr.dashboard;
  const d = data?.dashboard;
  // Hiç çiftçi yokken sıfır sayaçlar yerine ilk adımlar (müşteri gözüyle inceleme, 2026-12-15; KARARLAR 74).
  if (d && d.farmers === 0) return <FirstSteps />;
  return (
    <View style={{ gap: 12 }}>
      <View style={s.row}>
        <Stat value={d?.plansToday} label={t.plansToday} onPress={() => open('today')} />
        <Stat value={d?.sentToday} label={t.sentToday} onPress={() => open('sent_today')} />
        <Stat value={d?.drafts} label={t.drafts} warn={!!d && d.drafts > 0} onPress={() => open('drafts')} />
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

/** Alt kısım: çiftçi / uygulamada / N+ gün gidilmeyen (N = harita ayarı; dokununca ilgili liste). */
export function DealerSummaryBottom({ data }: { data: Summary | null }) {
  const t = tr.dashboard;
  const d = data?.dashboard;
  if (d && d.farmers === 0) return null;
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
        label={t.stale(data?.staleDays ?? DEFAULT_STALE_DAYS)}
        warn={!!d && d.staleFields + d.neverVisited > 0}
        onPress={() => router.push({ pathname: '/dealer/visits', params: { filter: 'over' } })}
      />
    </View>
  );
}

function FirstSteps() {
  const t = tr.dashboard.firstSteps;
  return (
    <View style={[s.card, { gap: 14, padding: 18 }]}>
      <Text style={s.cardTitle} accessibilityRole="header">
        {t.title}
      </Text>
      {t.steps.map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={[s.stepNo, i === 0 && { backgroundColor: colors.blue }]}>
            <Text style={[s.stepNoText, i === 0 && { color: colors.white }]}>{i + 1}</Text>
          </View>
          <Text style={[s.lineName, { flex: 1 }]}>{step}</Text>
        </View>
      ))}
      <BigButton title={t.start} onPress={() => router.push('/farmers/new')} />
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
  stepNo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNoText: { fontFamily, fontSize: 18, fontWeight: '800', color: colors.blue },
  row: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    minHeight: 84,
    backgroundColor: colors.card,
    ...shadow,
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
    ...shadow,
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
