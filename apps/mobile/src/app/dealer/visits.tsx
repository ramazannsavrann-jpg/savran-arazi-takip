import { tr } from '@savran/i18n';
import { getVisitSettings, listFieldVisits, type FieldVisitSummary } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import {
  DEFAULT_VISIT_SETTINGS,
  matchesVisitFilter,
  VISIT_TONE_FILTERS,
  visitAge,
  visitTone,
  type VisitSettings,
  type VisitToneFilter,
} from '@savran/shared';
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
import { tabBack } from '@/lib/tab-back';
import { keyboardList } from '@/lib/keyboard';
import { useRetryWhile } from '@/lib/retry';

/**
 * Bayi → Ziyaret: tüm araziler; hiç gidilmeyen ve en uzun süredir gidilmeyen önce.
 * Tümü · Sınırı aşan · Uzun süredir · Hiç gidilmeyen — haritayla aynı 4 durum, günler bayinin Harita renkleri
 * ayarından (Ramazan, 2026-12-13; eski gizli gün seçimi kalktı). Çiftçi/arazi adıyla arama.
 * Açılış ekranındaki "N+ gün gidilmedi" sayısı bu ekranı "Sınırı aşan" süzgeciyle açar.
 * Şimdilik ziyaret = o araziye yeni gübreleme planı yazılması (KARARLAR 37); başka telefonda yazılan
 * plan yenilemeden gelir (Realtime).
 */
export default function Visits() {
  const { membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const params = useLocalSearchParams<{ filter?: string }>();
  const fromParam = (v?: string): VisitToneFilter | null =>
    v === 'stale' || v === 'over' ? 'over' : v === 'long' || v === 'never' ? v : null;
  const [filter, setFilter] = useState<VisitToneFilter>(fromParam(params.filter) ?? 'all');
  // Açılış ekranından süzgeçli gelindiğinde (parametre değişince) süzgeci uygula: render sırasında ayarla.
  const [seenParam, setSeenParam] = useState(params.filter);
  if (params.filter !== seenParam) {
    setSeenParam(params.filter);
    const next = fromParam(params.filter);
    if (next) setFilter(next);
  }
  const [vs, setVs] = useState<VisitSettings>(DEFAULT_VISIT_SETTINGS);
  const [all, setAll] = useState<FieldVisitSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const latest = useLatest();
  const load = useCallback(() => {
    if (!dealerId) return;
    getVisitSettings(getSupabase(), dealerId)
      .then(setVs)
      .catch(() => undefined);
    latest(listFieldVisits(getSupabase(), { dealerId, filter: 'all', query: debounced }))
      .then((list) => {
        setAll(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId, debounced, latest]);
  const items = useMemo(
    () => all?.filter((i) => matchesVisitFilter(visitTone(visitAge(i.lastVisitAt), vs), filter)) ?? null,
    [all, vs, filter],
  );
  useFocusEffect(load);
  useRetryWhile(failed, load);
  const tables = useMemo(
    () => [
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
      { table: 'dealers', filter: `id=eq.${dealerId}` },
    ],
    [dealerId],
  );
  useLiveTables(dealerId ? `ziyaret-${dealerId}` : undefined, tables, load);

  const f = tr.visits.toneFilters;
  const empty = debounced
    ? tr.visits.noResult(debounced)
    : filter === 'all'
      ? tr.visits.empty
      : tr.visits.emptyFilter;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => tabBack('/dealer/visits')}
        label={membership?.dealerName ?? tr.appName}
        title={tr.visits.title}
      />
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
            <Chips style={{ alignSelf: 'stretch' }}>
              {VISIT_TONE_FILTERS.map((k) => (
                <Chip key={k} label={f[k]} on={filter === k} onPress={() => setFilter(k)} style={s.half} />
              ))}
            </Chips>
            <Text style={s.hint}>{tr.visits.toneHint(vs.recentDays, vs.warnDays)}</Text>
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
            settings={vs}
            onOpen={() => router.push({ pathname: '/fields/[id]', params: { id: item.fieldId } })}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
        {...keyboardList}
      />
    </View>
  );
}

const s = StyleSheet.create({
  count: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  // İki sütun, iki sıra: dört düğme taşmadan sığar (Ramazan: süzgeç tek bakışta anlaşılmalı)
  half: { flexBasis: '48%', flexGrow: 1 },
  hint: { fontFamily, fontSize: 15, color: colors.textSecondary },
});
