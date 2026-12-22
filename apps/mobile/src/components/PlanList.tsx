import { tr } from '@savran/i18n';
import { dayOfTimestamp, splitCrops, splitLatestPerField, visitAge } from '@savran/shared';
import {
  listMyFarmerLinkIds,
  listPlans,
  PLAN_LIST_LIMIT,
  realtimeInFilter,
  type MyFarmerLinkIds,
  type PlanListItem,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useLatest } from '@/lib/latest';
import { useLiveTables } from '@/lib/live';
import { usePlanDays } from '@/lib/plan-days';
import { getSupabase } from '@/lib/supabase';
import { Chip, Chips } from './Chip';
import { DateField } from './DateField';
import { Notice, TextField } from './form';
import { CropBox } from './CropImage';
import { Icon } from './Icon';
import { FarmerPlanCard } from './FarmerPlanCard';
import { PlanRow } from './PlanRow';
import { EmptyState } from './EmptyState';
import { PullRefresh } from './PullRefresh';
import { keyboardList } from '@/lib/keyboard';
import { useRetryWhile } from '@/lib/retry';

const daysSince = (at: string) => {
  const a = visitAge(at);
  return a.kind === 'days' ? a.days : a.kind === 'yesterday' ? 1 : 0;
};

type Mode = 'dealer' | 'cancelled' | 'farmer' | 'farmer_old' | 'farmer_cancelled';

/**
 * Plan listeleri:
 *  - dealer: Planlar ekranı — açılışta Bugün; Bugün · Dün · Tarih aralığı; çiftçi adıyla arama (eski tarihler dahil).
 *  - cancelled: İptal Edilenler (bayi) — Tümü · Bugün · Dün · Tarih aralığı + arama.
 *  - farmer: çiftçinin Planlarım — her arazinin en yeni planı; farmer_old: aynı arazinin eski planları;
 *    farmer_cancelled: çiftçinin İptal Edilenler (filtre yok).
 * Başka cihazda yazılan/gönderilen/iptal edilen plan yenilemeden gelir (Realtime, RLS).
 */
export function PlanList({
  mode,
  dealerId,
  header,
  footer,
}: {
  mode: Mode;
  dealerId?: string;
  header?: ReactElement;
  /** Çiftçi Planlarım'da liste sonu; eski plan sayısını alır. */
  footer?: ReactElement | ((olderCount: number) => ReactElement);
}) {
  const farmer = mode === 'farmer' || mode === 'farmer_old' || mode === 'farmer_cancelled';
  const cancelled = mode === 'cancelled' || mode === 'farmer_cancelled';
  const filters = !farmer;
  const days = usePlanDays(mode === 'dealer');
  const { from, to } = days;
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [plans, setPlans] = useState<PlanListItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const latest = useLatest();
  const load = useCallback(() => {
    if (!farmer && !dealerId) return;
    latest(
      listPlans(getSupabase(), {
        dealerId,
        day: debounced ? null : from,
        dayTo: to,
        query: debounced,
        cancelled,
        asFarmer: farmer,
      }),
    )
      .then((list) => {
        setPlans(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [farmer, dealerId, from, to, debounced, cancelled, latest]);

  useFocusEffect(load);
  useRetryWhile(failed, load);

  // Çiftçi: anlık yenileme yalnız bağlı olduğu çiftçi kayıtları ve bayilerle sınırlı (yük testi 2026-12-18).
  // Ekran her odaklandığında bağlantılar tazelenir (yeni bayiye bağlanınca abonelik de genişler).
  const [links, setLinks] = useState<MyFarmerLinkIds | 'failed' | null>(null);
  const loadLinks = useCallback(() => {
    if (!farmer) return;
    listMyFarmerLinkIds(getSupabase())
      .then((l) =>
        setLinks((prev) =>
          prev &&
          prev !== 'failed' &&
          prev.farmerIds.join() === l.farmerIds.join() &&
          prev.dealerIds.join() === l.dealerIds.join()
            ? prev
            : l,
        ),
      )
      .catch(() => setLinks((prev) => (prev && prev !== 'failed' ? prev : 'failed')));
  }, [farmer]);
  useFocusEffect(loadLinks);

  const tables = useMemo(() => {
    if (!farmer) {
      return [
        { table: 'fertilization_plans', filter: `dealer_id=eq.${dealerId}` },
        { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
      ];
    }
    if (!links) return [];
    const unfiltered = [{ table: 'fertilization_plans' }, { table: 'plan_versions' }];
    // Bağlantılar okunamadıysa eskisi gibi filtresiz dinlenir (RLS yine süzer).
    if (links === 'failed') return unfiltered;
    // Hiçbir bayiye bağlı değil: görebileceği plan yok, abone olunmaz.
    if (links.farmerIds.length === 0) return [];
    const byFarmer = realtimeInFilter('farmer_id', links.farmerIds);
    const byDealer = realtimeInFilter('dealer_id', links.dealerIds);
    if (!byFarmer || !byDealer) return unfiltered; // "in" sınırını aşan (pratikte olmaz)
    return [
      { table: 'fertilization_plans', filter: byFarmer },
      { table: 'plan_versions', filter: byDealer },
    ];
  }, [farmer, dealerId, links]);
  useLiveTables(
    tables.length > 0 && (farmer || dealerId) ? `planlar-${mode}-${dealerId ?? 'ciftci'}` : undefined,
    tables,
    load,
  );

  const top = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      {header}
      {filters ? (
        <>
          <TextField
            label={tr.plan.list.search}
            placeholder={tr.plan.list.searchPlaceholder}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {!debounced ? (
            <>
              <Chips>
                {cancelled ? (
                  <Chip
                    label={tr.plan.cancelledList.all}
                    on={days.picked === 'all'}
                    onPress={() => days.choose('all')}
                  />
                ) : null}
                <Chip
                  label={tr.plan.list.today}
                  on={days.picked === 'today'}
                  onPress={() => days.choose('today')}
                />
                <Chip
                  label={tr.plan.list.yesterday}
                  on={days.picked === 'yesterday'}
                  onPress={() => days.choose('yesterday')}
                />
                <Chip
                  label={tr.plan.list.pickRange}
                  on={days.picked === 'range'}
                  onPress={() => days.choose('range')}
                />
              </Chips>
              {/* Tarih aralığı (Ramazan, 2026-12-22): takvimden gün seçilince liste hemen gelir. */}
              {days.picked === 'range' ? (
                <View style={{ gap: 6 }}>
                  <View style={s.range}>
                    <View style={s.rangeCell}>
                      <DateField
                        label={tr.plan.list.rangeFrom}
                        value={from}
                        max={days.today}
                        onChange={days.setFrom}
                        clearable={false}
                      />
                    </View>
                    <View style={s.rangeCell}>
                      <DateField
                        label={tr.plan.list.rangeTo}
                        value={to}
                        max={days.today}
                        onChange={days.setTo}
                        clearable={false}
                      />
                    </View>
                  </View>
                  <Text style={s.rangeHint}>{tr.plan.list.rangeHint}</Text>
                </View>
              ) : null}
            </>
          ) : null}
          {plans ? (
            <Text style={s.count} accessibilityLiveRegion="polite">
              {debounced
                ? tr.plan.list.searchTitle(plans.length)
                : tr.plan.list.dayTitle(days.label, plans.length)}
            </Text>
          ) : null}
        </>
      ) : null}
      {failed ? <Notice kind="error">{tr.plan.errors.network}</Notice> : null}
      {plans && plans.length === PLAN_LIST_LIMIT ? <Notice kind="info">{tr.plan.list.tooMany}</Notice> : null}
    </View>
  );

  let empty: string = tr.plan.mine.empty;
  if (mode === 'dealer') empty = debounced ? tr.plan.list.noResult(debounced) : days.empty(tr.plan.list);
  if (mode === 'cancelled')
    empty = debounced
      ? tr.plan.list.noResult(debounced)
      : from === null
        ? tr.plan.cancelledList.empty
        : days.empty(tr.plan.cancelledList);
  if (mode === 'farmer_cancelled') empty = tr.plan.cancelledList.empty;
  if (mode === 'farmer_old') empty = tr.plan.mine.olderEmpty;

  const split = mode === 'farmer' || mode === 'farmer_old' ? splitLatestPerField(plans ?? []) : null;
  const data = split ? (mode === 'farmer' ? split.latest : split.older) : (plans ?? []);
  const foot = typeof footer === 'function' ? footer(split?.older.length ?? 0) : footer;
  // Çiftçi Planlarım: her arazinin en yeni planı; en son gönderilen açık gelir, diğerleri dokununca açılır.
  // İki ya da daha çok bayisi olan çiftçide planlar bayiye göre gruplanır (KARARLAR 74); en son plan gönderen bayi üstte.
  const grouped = mode === 'farmer' && new Set(data.map((p) => p.dealerId)).size > 1;
  const newestOf = new Map<string, string>();
  for (const p of data) {
    const at = newestOf.get(p.dealerId);
    if (!at || p.activityAt > at) newestOf.set(p.dealerId, p.activityAt);
  }
  const rest =
    mode === 'farmer'
      ? [...data].sort(
          (a, b) =>
            newestOf.get(b.dealerId)!.localeCompare(newestOf.get(a.dealerId)!) ||
            a.dealerId.localeCompare(b.dealerId) ||
            b.activityAt.localeCompare(a.activityAt),
        )
      : data;
  // En son plan hangi gün geldiyse o gün gelenlerin hepsi açık (Ramazan, 2026-12-23): çiftçi hiçbirini kaçırmasın.
  const newestDay =
    mode === 'farmer' && rest.length > 0
      ? dayOfTimestamp(rest.reduce((m, p) => (p.activityAt > m ? p.activityAt : m), ''))
      : null;
  const fresh = newestDay ? rest.filter((p) => dayOfTimestamp(p.activityAt) === newestDay) : [];
  const listRef = useRef<FlatList<PlanListItem>>(null);
  /** Çiftçinin elle açtığı / kapattığı kartlar; dokunulmamışsa o gün gelenler açıktır. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const open = (id: string) => router.push({ pathname: '/plans/[id]', params: { id } });

  return (
    <FlatList
      refreshControl={<PullRefresh onRefresh={load} />}
      data={rest}
      keyExtractor={(p) => p.planId}
      ref={listRef}
      onScrollToIndexFailed={({ index, averageItemLength }) => {
        listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
        setTimeout(() => listRef.current?.scrollToIndex({ index, animated: true }), 120);
      }}
      ListHeaderComponent={
        fresh.length > 1 ? (
          <View style={{ gap: 12 }}>
            {top}
            <View style={s.fresh}>
              <Text style={s.freshTitle} accessibilityRole="header">
                {tr.plan.mine.arrived(fresh.length, daysSince(fresh[0]!.activityAt))}
              </Text>
              {fresh.map((p) => (
                <Pressable
                  key={p.planId}
                  accessibilityRole="button"
                  accessibilityLabel={p.fieldName ?? p.crop ?? tr.plan.title}
                  onPress={() => listRef.current?.scrollToIndex({ index: rest.indexOf(p), animated: true })}
                  style={({ pressed }) => [s.freshRow, pressed && { backgroundColor: colors.blueSoft }]}
                >
                  <CropBox crop={splitCrops(p.crop)[0]} size={28} style={s.freshCrop} />
                  <Text style={s.freshName}>{p.fieldName ?? p.crop ?? tr.plan.title}</Text>
                  <Icon name="chevron" size={22} color={colors.blue} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          top
        )
      }
      ListFooterComponent={foot}
      ListEmptyComponent={plans ? <EmptyState icon="plan" text={empty} /> : undefined}
      renderItem={({ item, index }) => {
        const isOpen = toggled[item.planId] ?? fresh.includes(item);
        const row =
          mode === 'farmer' ? (
            <FarmerPlanCard
              plan={item}
              open={isOpen}
              onToggle={() => setToggled((t) => ({ ...t, [item.planId]: !isOpen }))}
            />
          ) : (
            <PlanRow
              plan={item}
              mode={farmer ? (cancelled ? 'farmer_cancelled' : 'farmer') : cancelled ? 'cancelled' : 'dealer'}
              showDate={!!debounced || from === null || from !== to || farmer}
              onPress={() => open(item.planId)}
            />
          );
        if (!grouped || (index > 0 && rest[index - 1]?.dealerId === item.dealerId)) return row;
        return (
          <View style={{ gap: 10 }}>
            <Text style={s.dealerHead} accessibilityRole="header">
              {item.dealerName ?? ''}
            </Text>
            {row}
          </View>
        );
      }}
      contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
      {...keyboardList}
    />
  );
}

const s = StyleSheet.create({
  count: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  range: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // Yazı büyütülünce iki kutu sığmazsa alt alta iner.
  rangeCell: { flexGrow: 1, minWidth: 140 },
  rangeHint: { fontFamily, fontSize: 16, color: colors.textSecondary },
  fresh: { backgroundColor: colors.card, borderRadius: sizes.radius, overflow: 'hidden', ...shadow },
  freshTitle: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text, padding: 14 },
  freshRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  freshCrop: { width: 38, height: 38, borderRadius: 10 },
  freshName: { flex: 1, fontFamily, fontSize: 18, fontWeight: '700', color: colors.blue },
  dealerHead: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 8 },
});
