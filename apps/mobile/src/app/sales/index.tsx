import { tr } from '@savran/i18n';
import {
  formatMoney,
  formatTrDate,
  isSeasonActive,
  seasonTotals,
  totalsByCurrency,
  type SeasonTotals,
} from '@savran/shared';
import type { SaleSeason } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/form';
import { OfflineNote } from '@/components/OfflineNote';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { deviceCurrency } from '@/lib/device-region';
import { useOnline } from '@/lib/online';
import { localToday, useMySales } from '@/lib/sales';
import { goBack } from '@/lib/back';

/**
 * Çiftçi → Satışlarım (ISTEKLER 32): en üstte devam eden sezonların toplam NET kazancı, altında her ürün sezonu
 * kartı net rakamıyla; biten sezonlar "Geçmiş sezonlar"da. Yalnız sahibi görür (RLS).
 */
export default function SalesHome() {
  const { session } = useAuth();
  const { data, failed } = useMySales();
  const online = useOnline();

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;

  const today = localToday();
  const cards = (data?.seasons ?? []).map((season) => ({
    season,
    totals: seasonTotals(data!.sales.filter((x) => x.seasonId === season.id)),
  }));
  const active = cards
    .filter((c) => isSeasonActive(c.season.endsOn, today))
    .sort((a, b) => a.season.endsOn.localeCompare(b.season.endsOn));
  const past = cards.filter((c) => !isSeasonActive(c.season.endsOn, today));
  const totals = totalsByCurrency(active.map((c) => ({ currency: c.season.currency, net: c.totals.net })));

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.sales.title} onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 14, paddingBottom: 48 }}>
        {failed ? <Notice kind="error">{tr.sales.errors.network}</Notice> : null}
        <View style={s.hero} accessible accessibilityLabel={tr.sales.activeTotal}>
          <Text style={s.heroLabel}>{tr.sales.activeTotal}</Text>
          {(totals.length
            ? totals
            : [{ currency: cards[0]?.season.currency ?? deviceCurrency(), net: 0 }]
          ).map((t) => (
            <Text key={t.currency} style={s.heroValue}>
              {formatMoney(t.net, t.currency)}
            </Text>
          ))}
          <Text style={s.heroNote}>{tr.sales.privacyNote}</Text>
        </View>

        {data && cards.length > 0 ? (
          <View style={{ gap: 6 }}>
            <BigButton
              title={tr.sales.addSale}
              disabled={!online}
              onPress={() => router.push('/sales/sale')}
            />
            <OfflineNote online={online} />
          </View>
        ) : null}

        {data && cards.length === 0 ? <EmptyState icon="report" text={tr.sales.empty} /> : null}

        {active.map((c) => (
          <SeasonCard key={c.season.id} season={c.season} totals={c.totals} />
        ))}

        <BigButton
          variant="secondary"
          title={tr.sales.addSeason}
          disabled={!online}
          onPress={() => router.push('/sales/season')}
        />

        {past.length > 0 ? <Text style={s.section}>{tr.sales.pastSeasons}</Text> : null}
        {past.map((c) => (
          <SeasonCard key={c.season.id} season={c.season} totals={c.totals} past />
        ))}
      </ScrollView>
    </View>
  );
}

function SeasonCard({ season, totals, past }: { season: SaleSeason; totals: SeasonTotals; past?: boolean }) {
  const end = formatTrDate(season.endsOn);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${season.name}. ${tr.sales.net}: ${formatMoney(totals.net, season.currency)}`}
      onPress={() => router.push({ pathname: '/sales/[id]', params: { id: season.id } })}
      style={({ pressed }) => [s.card, past && s.cardPast, pressed && { opacity: 0.8 }]}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.cardTitle}>{season.name}</Text>
        <Text style={s.cardMeta}>
          {[past ? tr.sales.ended(end) : tr.sales.endsOn(end), tr.sales.saleCount(totals.count)].join(' · ')}
        </Text>
        <Text style={s.cardNet}>
          {tr.sales.net}: {formatMoney(totals.net, season.currency)}
        </Text>
      </View>
      <Icon name="chevron" size={24} color={colors.navy} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.navy, borderRadius: sizes.radiusLg, padding: 20, gap: 6 },
  heroLabel: { fontFamily, fontSize: 17, fontWeight: '700', color: '#DCEBFA' },
  heroValue: { fontFamily, fontSize: 34, fontWeight: '800', color: colors.white },
  heroNote: { fontFamily, fontSize: 15, color: '#C9D7E6' },
  section: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardPast: { backgroundColor: colors.muted },
  cardTitle: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  cardMeta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  cardNet: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.okText },
});
