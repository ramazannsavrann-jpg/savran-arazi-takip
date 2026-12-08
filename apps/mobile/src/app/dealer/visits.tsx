import { tr } from '@savran/i18n';
import { listFieldVisits, type FieldVisitSummary, type VisitFilter } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Chip, Chips } from '@/components/Chip';
import { Notice, TextField } from '@/components/form';
import { Body, TopBand } from '@/components/ui';
import { VisitRow } from '@/components/VisitRow';
import { useMyDealer } from '@/lib/auth';
import { useLatest } from '@/lib/latest';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';

/**
 * Bayi → Ziyaret: tüm araziler; hiç gidilmeyen ve en uzun süredir gidilmeyen önce.
 * Tümü · Hiç gidilmeyen · 30 günden eski; çiftçi/arazi adıyla arama. Her satırda "Ziyaret kaydet".
 * Başka telefonda kaydedilen ziyaret yenilemeden gelir (Realtime).
 */
export default function Visits() {
  const { membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [filter, setFilter] = useState<VisitFilter>('all');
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
    latest(listFieldVisits(getSupabase(), { dealerId, filter, query: debounced }))
      .then((list) => {
        setItems(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId, filter, debounced, latest]);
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
              <Chip label={f.stale} on={filter === 'stale'} onPress={() => setFilter('stale')} />
            </Chips>
            {failed ? <Notice kind="error">{tr.visits.errors.network}</Notice> : null}
            {items ? (
              <Text style={s.count} accessibilityLiveRegion="polite">
                {tr.visits.count(items.length)}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={items ? <Body>{empty}</Body> : undefined}
        renderItem={({ item }) => (
          <VisitRow
            item={item}
            onOpen={() => router.push({ pathname: '/fields/[id]', params: { id: item.fieldId } })}
            onRecord={() => router.push({ pathname: '/visits/new', params: { fieldId: item.fieldId } })}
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
});
