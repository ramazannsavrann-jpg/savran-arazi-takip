import { tr } from '@savran/i18n';
import { FARMER_LIST_LIMIT, listFarmers, type Farmer } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Chip, Chips } from '@/components/Chip';
import { FarmerCard } from '@/components/FarmerCard';
import { Notice, TextField } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { PullRefresh } from '@/components/PullRefresh';
import { tabBack } from '@/lib/tab-back';
import { keyboardList } from '@/lib/keyboard';
import { useRetryWhile } from '@/lib/retry';

type LinkFilter = 'all' | 'linked' | 'notLinked';

/**
 * Bayi → Çiftçiler: arama (ad veya telefon), Tümü / Uygulamada / Bağlı değil, "Çiftçi ekle", liste.
 * Açılış ekranındaki "Uygulamada" sayısı bu ekranı süzgeçli açar. Başka cihazdaki değişiklik anında gelir.
 */
export default function Farmers() {
  const { membership } = useMyDealer();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [linkFilter, setLinkFilter] = useState<LinkFilter>(params.filter === 'linked' ? 'linked' : 'all');
  const [seenParam, setSeenParam] = useState(params.filter);
  if (params.filter !== seenParam) {
    setSeenParam(params.filter);
    if (params.filter === 'linked') setLinkFilter('linked');
  }
  const dealerId = membership?.dealerId;
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [farmers, setFarmers] = useState<Farmer[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const latest = useLatest();
  const load = useCallback(() => {
    if (!dealerId) return;
    latest(listFarmers(getSupabase(), dealerId, debounced))
      .then((list) => {
        setFarmers(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId, debounced, latest]);

  // Ekrana her dönüşte tazele + başka cihazdaki değişiklik anında gelsin.
  useFocusEffect(load);
  useRetryWhile(failed, load);
  useLiveTable(dealerId && `ciftciler-${dealerId}`, 'farmers', `dealer_id=eq.${dealerId}`, load);
  useLiveTable(dealerId && `ciftci-bag-${dealerId}`, 'farmer_links', `dealer_id=eq.${dealerId}`, load);

  const header = (
    <View style={{ gap: 16, marginBottom: 4 }}>
      <BigButton title={tr.farmers.add} onPress={() => router.push('/farmers/new')} />
      <TextField
        label={tr.farmers.search}
        placeholder={tr.farmers.searchPlaceholder}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <Chips>
        {(['all', 'linked', 'notLinked'] as const).map((f) => (
          <Chip
            key={f}
            label={tr.farmers.filters[f]}
            on={linkFilter === f}
            onPress={() => setLinkFilter(f)}
          />
        ))}
      </Chips>
      {failed ? <Notice kind="error">{tr.farmers.errors.network}</Notice> : null}
      {farmers && farmers.length === FARMER_LIST_LIMIT ? (
        <Notice kind="info">{tr.farmers.tooMany}</Notice>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => tabBack('/dealer/farmers')}
        label={membership?.dealerName ?? tr.appName}
        title={tr.farmers.title}
        subtitle={farmers && !debounced.trim() ? tr.farmers.count(farmers.length) : undefined}
      />
      <FlatList
        refreshControl={<PullRefresh onRefresh={load} />}
        data={(farmers ?? []).filter((f) =>
          linkFilter === 'all' ? true : linkFilter === 'linked' ? f.linked : !f.linked,
        )}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          farmers ? (
            <EmptyState
              icon="users"
              text={debounced.trim() ? tr.farmers.noResult(debounced.trim()) : tr.farmers.empty}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <FarmerCard
            farmer={item}
            onPress={() => router.push({ pathname: '/farmers/[id]', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
        {...keyboardList}
      />
    </View>
  );
}
