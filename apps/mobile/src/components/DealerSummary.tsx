import { tr } from '@savran/i18n';
import { cropKind, splitCrops, todayYmd, type CropKind } from '@savran/shared';
import {
  getDealerDashboard,
  getVisitSettings,
  listPlans,
  type DealerDashboard,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { CropArt } from '@/components/CropImage';
import { Icon } from '@/components/Icon';
import { initials } from '@/components/ListCard';
import { BigButton } from '@/components/ui';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';

/** Ziyaret uyarısının varsayılan gün sayısı (seracılık — Ramazan, 2026-12-09); bayinin harita ayarı yoksa. */
export const DEFAULT_STALE_DAYS = 7;

type Summary = {
  dashboard: DealerDashboard;
  authors: { name: string; count: number; crops: CropKind[] }[];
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
    Promise.all([counts, listPlans(supabase, { dealerId, day: todayYmd() })])
      .then(([{ dashboard, staleDays }, today]) => {
        const perAuthor = new Map<string, { count: number; crops: Set<CropKind> }>();
        for (const p of today) {
          const n = p.authorName ?? tr.plan.deletedUser;
          const a = perAuthor.get(n) ?? { count: 0, crops: new Set<CropKind>() };
          a.count += 1;
          for (const c of splitCrops(p.crop)) a.crops.add(cropKind(c));
          perAuthor.set(n, a);
        }
        const authors = [...perAuthor].map(([name, a]) => ({ name, count: a.count, crops: [...a.crops] }));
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

/** Çok çalışanlı bayide kutu uzamasın: ilk 3 kişi, gerisi "Hepsini gör". */
const MAX_AUTHORS = 3;

/** Üst kısım: tek kutuda bugünün sayıları (dokununca liste) ve bugün plan yazanlar (dokununca o kişinin planları). */
export function DealerSummaryTop({ data }: { data: Summary | null }) {
  const t = tr.dashboard;
  const d = data?.dashboard;
  const [all, setAll] = useState(false);
  // Hiç çiftçi yokken sıfır sayaçlar yerine ilk adımlar (müşteri gözüyle inceleme, 2026-12-15; KARARLAR 74).
  if (d && d.farmers === 0) return <FirstSteps />;
  const authors = data?.authors ?? [];
  const shown = all || authors.length <= MAX_AUTHORS + 1 ? authors : authors.slice(0, MAX_AUTHORS);
  return (
    <View style={s.box}>
      <View style={{ flexDirection: 'row' }}>
        <Cell value={d?.plansToday} label={t.plansToday} onPress={() => open('today')} />
        <Cell value={d?.sentToday} label={t.sentToday} onPress={() => open('sent_today')} divider />
        <Cell
          value={d?.drafts}
          label={t.drafts}
          warn={!!d && d.drafts > 0}
          onPress={() => open('drafts')}
          divider
        />
      </View>
      {shown.map((a) => (
        <Pressable
          key={a.name}
          accessibilityRole="button"
          accessibilityLabel={`${a.name}: ${t.authorPlans(a.count)}`}
          onPress={() => open('author', a.name)}
          style={({ pressed }) => [s.author, pressed && { backgroundColor: colors.blueSoft }]}
        >
          <View style={s.initials}>
            <Text style={s.initialsText}>{initials(a.name)}</Text>
          </View>
          <View style={s.who}>
            <Text style={[s.lineName, { flexShrink: 1 }]}>{a.name}</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {a.crops.slice(0, 3).map((c) => (
                <CropArt key={c} kind={c} size={26} />
              ))}
            </View>
          </View>
          <Text style={s.lineValue}>{t.authorPlans(a.count)}</Text>
          <Icon name="chevron" size={20} color={colors.blue} />
        </Pressable>
      ))}
      {shown.length < authors.length || all ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setAll(!all)}
          style={({ pressed }) => [
            s.author,
            { justifyContent: 'center' },
            pressed && { backgroundColor: colors.blueSoft },
          ]}
        >
          <Text style={[s.lineName, { color: colors.blue }]}>
            {all ? t.showLess : t.showAll(authors.length)}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Cell({
  value,
  label,
  warn = false,
  divider = false,
  onPress,
}: {
  value: number | undefined;
  label: string;
  warn?: boolean;
  divider?: boolean;
  onPress: () => void;
}) {
  const shown = value === undefined ? '–' : String(value);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      onPress={onPress}
      style={({ pressed }) => [
        s.cell,
        divider && { borderLeftWidth: 1, borderLeftColor: colors.line },
        warn && { backgroundColor: '#FFD36B' },
        pressed && { backgroundColor: colors.blueSoft },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[s.value, warn && { color: '#3D2600' }]}>{shown}</Text>
        <Icon name="chevron" size={18} color={warn ? '#3D2600' : colors.blue} />
      </View>
      <Text style={[s.label, warn && { color: '#3D2600' }]}>{label}</Text>
    </Pressable>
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
      style={({ pressed }) => [s.stat, warn && s.statWarn, pressed && { backgroundColor: colors.blueSoft }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[s.value, warn && { color: colors.warnText }]}>{shown}</Text>
        <Icon name="chevron" size={18} color={colors.blue} />
      </View>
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
  box: { backgroundColor: colors.card, borderRadius: sizes.radius, overflow: 'hidden', ...shadow },
  cell: { flex: 1, minHeight: 84, paddingHorizontal: 9, paddingVertical: 10, justifyContent: 'center' },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  // Uzun adda ürün resimleri alt satıra iner.
  who: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    paddingVertical: 6,
  },
  initials: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: { fontFamily, fontSize: 14, fontWeight: '800', color: colors.white },
  lineName: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.text },
  lineValue: { fontFamily, fontSize: 16, fontWeight: '800', color: colors.navy },
});
