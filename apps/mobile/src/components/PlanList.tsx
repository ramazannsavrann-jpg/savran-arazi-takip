import { tr } from '@savran/i18n';
import { addDays, formatTrDate, istanbulToday, parseTrDate } from '@savran/shared';
import { listPlans, PLAN_LIST_LIMIT, type PlanListItem } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLatest } from '@/lib/latest';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';
import { Notice, TextField } from './form';
import { PlanRow } from './PlanRow';
import { BigButton, Body } from './ui';

type Mode = 'dealer' | 'cancelled' | 'farmer' | 'farmer_cancelled';
/** null = tüm tarihler (yalnız İptal Edilenler'de). */
type Day = string | null;

/**
 * Plan listeleri:
 *  - dealer: Planlar ekranı — açılışta Bugün; Bugün · Dün · Tarih seç; çiftçi adıyla arama (eski tarihler dahil).
 *  - cancelled: İptal Edilenler (bayi) — Tümü · Bugün · Dün · Tarih seç + arama.
 *  - farmer / farmer_cancelled: çiftçinin Planlarım / İptal Edilenler (filtre yok).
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
  footer?: ReactElement;
}) {
  const farmer = mode === 'farmer' || mode === 'farmer_cancelled';
  const cancelled = mode === 'cancelled' || mode === 'farmer_cancelled';
  const filters = !farmer;
  const [day, setDay] = useState<Day>(mode === 'dealer' ? istanbulToday() : null);
  const [picking, setPicking] = useState(false);
  const [dateText, setDateText] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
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
        day: debounced ? null : day,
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
  }, [farmer, dealerId, day, debounced, cancelled, latest]);

  useFocusEffect(load);
  const tables = useMemo(
    () =>
      farmer
        ? [{ table: 'fertilization_plans' }, { table: 'plan_versions' }]
        : [
            { table: 'fertilization_plans', filter: `dealer_id=eq.${dealerId}` },
            { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
          ],
    [farmer, dealerId],
  );
  useLiveTables(farmer || dealerId ? `planlar-${mode}-${dealerId ?? 'ciftci'}` : undefined, tables, load);

  const today = istanbulToday();
  const yesterday = addDays(today, -1);
  const dayLabel =
    day === null
      ? tr.plan.cancelledList.all
      : day === today
        ? tr.plan.list.today
        : day === yesterday
          ? tr.plan.list.yesterday
          : formatTrDate(day);
  const choose = (d: Day) => {
    setDay(d);
    setPicking(false);
    setDateError(null);
    setQuery('');
  };
  const showPicked = () => {
    const iso = parseTrDate(dateText);
    if (!iso) return setDateError(tr.plan.list.dateInvalid);
    choose(iso);
  };
  const otherDay = day !== null && day !== today && day !== yesterday;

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
            <View style={s.chips}>
              {cancelled ? (
                <Chip
                  label={tr.plan.cancelledList.all}
                  on={day === null && !picking}
                  onPress={() => choose(null)}
                />
              ) : null}
              <Chip label={tr.plan.list.today} on={day === today && !picking} onPress={() => choose(today)} />
              <Chip
                label={tr.plan.list.yesterday}
                on={day === yesterday && !picking}
                onPress={() => choose(yesterday)}
              />
              <Chip
                label={otherDay && !picking ? formatTrDate(day) : tr.plan.list.pickDate}
                on={picking || otherDay}
                onPress={() => {
                  setDateText(day ? formatTrDate(day) : '');
                  setPicking(true);
                }}
              />
            </View>
          ) : null}
          {picking && !debounced ? (
            <View style={{ gap: 10 }}>
              <TextField
                label={tr.plan.list.dateLabel}
                placeholder={tr.plan.list.datePlaceholder}
                value={dateText}
                onChangeText={setDateText}
                error={dateError}
                keyboardType="numbers-and-punctuation"
                onSubmitEditing={showPicked}
              />
              <BigButton title={tr.plan.list.show} onPress={showPicked} />
            </View>
          ) : null}
          {plans ? (
            <Text style={s.count} accessibilityLiveRegion="polite">
              {debounced
                ? tr.plan.list.searchTitle(plans.length)
                : tr.plan.list.dayTitle(dayLabel, plans.length)}
            </Text>
          ) : null}
        </>
      ) : null}
      {failed ? <Notice kind="error">{tr.plan.errors.network}</Notice> : null}
      {plans && plans.length === PLAN_LIST_LIMIT ? <Notice kind="info">{tr.plan.list.tooMany}</Notice> : null}
    </View>
  );

  let empty: string = tr.plan.mine.empty;
  if (mode === 'dealer')
    empty = debounced ? tr.plan.list.noResult(debounced) : tr.plan.list.emptyDay(dayLabel);
  if (mode === 'cancelled')
    empty = debounced
      ? tr.plan.list.noResult(debounced)
      : day === null
        ? tr.plan.cancelledList.empty
        : tr.plan.cancelledList.emptyDay(dayLabel);
  if (mode === 'farmer_cancelled') empty = tr.plan.cancelledList.empty;

  return (
    <FlatList
      data={plans ?? []}
      keyExtractor={(p) => p.planId}
      ListHeaderComponent={top}
      ListFooterComponent={footer}
      ListEmptyComponent={plans ? <Body>{empty}</Body> : undefined}
      renderItem={({ item }) => (
        <PlanRow
          plan={item}
          mode={farmer ? (cancelled ? 'cancelled' : 'farmer') : cancelled ? 'cancelled' : 'dealer'}
          showDate={!!debounced || day === null || farmer}
          onPress={() => router.push({ pathname: '/plans/[id]', params: { id: item.planId } })}
        />
      )}
      contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    />
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && s.chipOn]}
    >
      <Text style={[s.chipText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 52,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 26,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.navy },
  count: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
});
