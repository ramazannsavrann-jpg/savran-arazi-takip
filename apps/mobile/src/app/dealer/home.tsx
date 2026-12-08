import { tr } from '@savran/i18n';
import { getDealerDashboard, type DealerDashboard } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Notice } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';

/**
 * Bayi → Ana sayfa (Ramazan, 2026-12-08 — KARARLAR 55): uygulama açılınca özet. Bugün yazılan/gönderilen plan,
 * bu ay yazılan plan, gönderilmeyi bekleyen, çiftçi / bağlı çiftçi / arazi, ziyaret uyarıları; büyük kısayollar.
 * Sayılar sunucuda (dealer_dashboard, RLS); başka cihazda yazılan plan yenilemeden yansır.
 */
export default function DealerHome() {
  const { membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [data, setData] = useState<DealerDashboard | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (!dealerId) return;
    getDealerDashboard(getSupabase(), dealerId)
      .then((d) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId]);
  useFocusEffect(load);
  useLiveTables(
    dealerId ? `ana-sayfa-${dealerId}` : undefined,
    [
      { table: 'fertilization_plans', filter: `dealer_id=eq.${dealerId}` },
      { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
      { table: 'farmers', filter: `dealer_id=eq.${dealerId}` },
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
    ],
    load,
  );

  const t = tr.dashboard;
  const d = data;
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership?.dealerName ?? tr.appName} title={t.title} />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 40 }}>
        <BigButton
          title={tr.plan.newPlan}
          hint={tr.plan.newPlanHint}
          onPress={() => router.push('/plans/pick-field')}
        />
        {failed ? <Notice kind="error">{t.loadError}</Notice> : null}

        <Section title={t.today}>
          <Stat value={d?.plansToday} label={t.plansToday} onPress={() => router.push('/dealer/plans')} />
          <Stat value={d?.sentToday} label={t.sentToday} onPress={() => router.push('/dealer/plans')} />
        </Section>

        <Section title={t.month}>
          <Stat value={d?.plansMonth} label={t.plansMonth} />
          <Stat
            value={d?.drafts}
            label={t.drafts}
            warn={!!d && d.drafts > 0}
            onPress={() => router.push('/dealer/plans')}
          />
        </Section>

        <Section title={t.farmersTitle}>
          <Stat value={d?.farmers} label={t.farmers} onPress={() => router.push('/dealer/farmers')} />
          <Stat value={d?.linkedFarmers} label={t.linked} />
          <Stat value={d?.fields} label={t.fields} />
        </Section>

        <Section title={t.visitsTitle}>
          <Stat
            value={d?.neverVisited}
            label={t.neverVisited}
            warn={!!d && d.neverVisited > 0}
            onPress={() => router.push('/dealer/visits')}
          />
          <Stat
            value={d?.staleFields}
            label={t.stale}
            warn={!!d && d.staleFields > 0}
            onPress={() => router.push('/dealer/visits')}
          />
        </Section>

        <BigButton variant="secondary" title={t.addFarmer} onPress={() => router.push('/farmers/new')} />
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.section} accessibilityRole="header">
        {title}
      </Text>
      <View style={s.row}>{children}</View>
    </View>
  );
}

/** Büyük sayı kartı; dokununca ilgili ekran açılır (varsa). */
function Stat({
  value,
  label,
  warn = false,
  onPress,
}: {
  value: number | undefined;
  label: string;
  warn?: boolean;
  onPress?: () => void;
}) {
  const shown = value === undefined ? '–' : String(value);
  const body = (
    <>
      <Text style={[s.value, warn && { color: '#B42318' }]}>{shown}</Text>
      <Text style={s.label}>{label}</Text>
    </>
  );
  const style = [s.card, warn && s.cardWarn];
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      onPress={onPress}
      style={({ pressed }) => [...style, pressed && { opacity: 0.8 }]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={style} accessible accessibilityLabel={`${label}: ${shown}`}>
      {body}
    </View>
  );
}

const s = StyleSheet.create({
  section: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  card: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 96,
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 14,
    justifyContent: 'center',
    gap: 2,
  },
  cardWarn: { borderColor: '#B42318', backgroundColor: '#FEF3F2' },
  value: { fontFamily, fontSize: 34, fontWeight: '800', color: colors.navy },
  label: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.textSecondary },
});
