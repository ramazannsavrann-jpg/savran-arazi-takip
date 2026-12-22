import { tr } from '@savran/i18n';
import { getVisitSettings, listFieldVisits, type FieldVisitSummary } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import {
  DEFAULT_VISIT_SETTINGS,
  visitAge,
  textColorOn,
  visitTone,
  type VisitSettings,
  type VisitTone,
  visitToneRange,
} from '@savran/shared';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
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
  // Açılış ekranındaki "N+ gün gidilmedi" sayısı = "Önce bunlara gidin" bölümü: Tümü ile açılır, bölüm en üsttedir.
  const fromParam = (v?: string): VisitTone | 'all' => (v === 'long' || v === 'never' ? v : 'all');
  const [filter, setFilter] = useState<VisitTone | 'all'>(fromParam(params.filter));
  // Açılış ekranından süzgeçli gelindiğinde (parametre değişince) süzgeci uygula: render sırasında ayarla.
  const [seenParam, setSeenParam] = useState(params.filter);
  if (params.filter !== seenParam) {
    setSeenParam(params.filter);
    if (params.filter) setFilter(fromParam(params.filter));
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
  // Her arazi tek bir durumdadır; kutulardaki sayılar toplanınca "Tümü" eder.
  const toned = useMemo(
    () => all?.map((item) => ({ item, tone: visitTone(visitAge(item.lastVisitAt), vs) })) ?? null,
    [all, vs],
  );
  const items = useMemo(
    () => toned?.filter((x) => filter === 'all' || x.tone === filter) ?? null,
    [toned, filter],
  );
  const sections = useMemo(() => {
    const first = (items ?? []).filter((x) => x.tone !== 'recent').map((x) => x.item);
    const recent = (items ?? []).filter((x) => x.tone === 'recent').map((x) => x.item);
    return [
      { title: `${tr.visits.firstTitle} · ${first.length}`, data: first },
      { title: `${tr.visits.recentTitle} · ${recent.length}`, data: recent },
    ].filter((x) => x.data.length > 0);
  }, [items]);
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

  const n = (tone: VisitTone) => toned?.filter((x) => x.tone === tone).length;
  const range = (tone: VisitTone) => {
    const r = visitToneRange(tone, vs);
    return !r ? '' : r[1] === null ? tr.map.rangeUp(r[0]) : tr.map.range(r[0], r[1]);
  };
  const cells = [
    { key: 'all' as const, n: toned?.length, label: tr.visits.toneFilters.all, sub: '', color: colors.white },
    { key: 'never' as const, n: n('never'), label: tr.visits.cells.never, sub: '', color: vs.colors.never },
    {
      key: 'long' as const,
      n: n('long'),
      label: tr.visits.cells.long,
      sub: range('long'),
      color: vs.colors.long,
    },
    {
      key: 'warn' as const,
      n: n('warn'),
      label: tr.visits.cells.warn,
      sub: range('warn'),
      color: vs.colors.warn,
    },
  ];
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
      <SectionList
        refreshControl={<PullRefresh onRefresh={load} />}
        sections={sections}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text style={s.count} accessibilityRole="header">
            {section.title}
          </Text>
        )}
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
            <View style={s.cells}>
              {cells.map((c) => (
                <Pressable
                  key={c.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === c.key }}
                  accessibilityLabel={`${c.label} ${c.sub}: ${c.n ?? ''}`}
                  onPress={() => setFilter(c.key)}
                  style={({ pressed }) => [
                    s.cell,
                    filter === c.key && s.cellOn,
                    pressed && { backgroundColor: colors.blueSoft },
                  ]}
                >
                  <View style={[s.dot, { backgroundColor: c.color }, c.key === 'all' && s.dotAll]}>
                    <Text style={[s.dotText, { color: textColorOn(c.color) }]}>{c.n ?? '–'}</Text>
                  </View>
                  <Text style={s.cellText}>{c.label}</Text>
                  {c.sub ? <Text style={s.cellSub}>{c.sub}</Text> : null}
                </Pressable>
              ))}
            </View>
            {failed ? <Notice kind="error">{tr.visits.errors.network}</Notice> : null}
          </View>
        }
        ListEmptyComponent={toned ? <EmptyState icon="pin" text={empty} /> : undefined}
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
  count: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 4 },
  cells: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 6,
    gap: 4,
    backgroundColor: colors.card,
    borderRadius: sizes.radius,
    ...shadow,
  },
  // Dar ekranda ya da büyük yazıda ikişer ikişer iner.
  cell: {
    flexGrow: 1,
    flexBasis: 78,
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cellOn: { borderColor: colors.blue, backgroundColor: colors.blueSoft },
  dot: {
    minWidth: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  dotAll: { borderWidth: 2, borderColor: colors.navy },
  dotText: { fontFamily, fontSize: 18, fontWeight: '800' },
  cellText: { fontFamily, fontSize: 14, fontWeight: '700', color: colors.text, textAlign: 'center' },
  cellSub: { fontFamily, fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
});
