import { tr } from '@savran/i18n';
import { listFieldVisits, type FieldVisitSummary, type VisitFilter } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { STALE_VISIT_DAYS } from '@savran/shared';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Chip, Chips } from '@/components/Chip';
import { Notice, TextField } from '@/components/form';
import { TopBand } from '@/components/ui';
import { VisitRow } from '@/components/VisitRow';
import { useMyDealer } from '@/lib/auth';
import { useLatest } from '@/lib/latest';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { PullRefresh } from '@/components/PullRefresh';

/**
 * Bayi → Ziyaret: tüm araziler; hiç gidilmeyen ve en uzun süredir gidilmeyen önce.
 * Tümü · Hiç gidilmeyen · "N+ gün gidilmedi" (N'yi bayi seçer/yazar, varsayılan 7 — Ramazan, 2026-12-09);
 * çiftçi/arazi adıyla arama. Açılış ekranındaki "7+ gün gidilmedi" sayısı bu ekranı süzgeçli açar.
 * Şimdilik ziyaret = o araziye yeni gübreleme planı yazılması (KARARLAR 37); başka telefonda yazılan
 * plan yenilemeden gelir (Realtime).
 */
export default function Visits() {
  const { membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<VisitFilter>(params.filter === 'stale' ? 'stale' : 'all');
  // Açılış ekranından süzgeçli gelindiğinde (parametre değişince) süzgeci uygula: render sırasında ayarla.
  const [seenParam, setSeenParam] = useState(params.filter);
  if (params.filter !== seenParam) {
    setSeenParam(params.filter);
    if (params.filter === 'stale') setFilter('stale');
  }
  const [staleDays, setStaleDays] = useState(STALE_VISIT_DAYS);
  const [otherDays, setOtherDays] = useState('');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<FieldVisitSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const latest = useLatest();
  const load = useCallback(() => {
    if (!dealerId) return;
    latest(listFieldVisits(getSupabase(), { dealerId, filter, query: debounced, staleDays }))
      .then((list) => {
        setItems(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId, filter, debounced, staleDays, latest]);
  useFocusEffect(load);
  const tables = useMemo(
    () => [
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
    ],
    [dealerId],
  );
  useLiveTables(dealerId ? `ziyaret-${dealerId}` : undefined, tables, load);

  const f = tr.visits.filters;
  const empty = debounced
    ? tr.visits.noResult(debounced)
    : filter === 'all'
      ? tr.visits.empty
      : tr.visits.emptyFilter;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership?.dealerName ?? tr.appName} title={tr.visits.title} />
      <FlatList
        refreshControl={<PullRefresh onRefresh={load} />}
        data={items ?? []}
        keyExtractor={(i) => i.fieldId}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 4 }}>
            <TextField
              label={tr.visits.search}
              placeholder={tr.visits.searchPlaceholder}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            <Chips>
              <Chip label={f.all} on={filter === 'all'} onPress={() => setFilter('all')} />
              <Chip label={f.never} on={filter === 'never'} onPress={() => setFilter('never')} />
              <Chip label={f.stale(staleDays)} on={filter === 'stale'} onPress={() => setFilter('stale')} />
            </Chips>
            {filter === 'stale' ? (
              <View style={{ gap: 8 }}>
                <Text style={s.label}>{tr.visits.staleDays}</Text>
                <Chips>
                  {[3, 7, 15, 30].map((d) => (
                    <Chip
                      key={d}
                      label={String(d)}
                      on={staleDays === d && !otherDays}
                      onPress={() => {
                        setOtherDays('');
                        setStaleDays(d);
                      }}
                    />
                  ))}
                </Chips>
                <TextField
                  label={tr.visits.staleDaysOther}
                  hint={tr.visits.staleDaysHint}
                  value={otherDays}
                  onChangeText={(t) => {
                    const v = t.replace(/[^0-9]/g, '').slice(0, 3);
                    setOtherDays(v);
                    const n = Number(v);
                    if (n >= 1) setStaleDays(n);
                  }}
                  keyboardType="number-pad"
                  inputMode="numeric"
                />
              </View>
            ) : null}
            {failed ? <Notice kind="error">{tr.visits.errors.network}</Notice> : null}
            {items ? (
              <Text style={s.count} accessibilityLiveRegion="polite">
                {tr.visits.count(items.length)}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={items ? <EmptyState icon="pin" text={empty} /> : undefined}
        renderItem={({ item }) => (
          <VisitRow
            item={item}
            staleDays={staleDays}
            onOpen={() => router.push({ pathname: '/fields/[id]', params: { id: item.fieldId } })}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const s = StyleSheet.create({
  count: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  label: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.text },
});
