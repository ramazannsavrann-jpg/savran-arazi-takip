import { tr } from '@savran/i18n';
import { FARMER_LIST_LIMIT, listFarmers, type Farmer } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';
import { FarmerCard } from '@/components/FarmerCard';
import { Notice, TextField } from '@/components/form';
import { BigButton, Body, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';

/** Bayi → Çiftçiler: arama (ad veya telefon), "Çiftçi ekle", liste. Başka cihazdaki değişiklik anında gelir. */
export default function Farmers() {
  const { membership } = useMyDealer();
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
  useLiveTable(dealerId && `ciftciler-${dealerId}`, 'farmers', `dealer_id=eq.${dealerId}`, load);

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
      {failed ? <Notice kind="error">{tr.farmers.errors.network}</Notice> : null}
      {farmers && farmers.length === FARMER_LIST_LIMIT ? (
        <Notice kind="info">{tr.farmers.tooMany}</Notice>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={membership?.dealerName ?? tr.appName}
        title={tr.farmers.title}
        subtitle={farmers && !debounced.trim() ? tr.farmers.count(farmers.length) : undefined}
      />
      <FlatList
        data={farmers ?? []}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          farmers ? (
            <Body>{debounced.trim() ? tr.farmers.noResult(debounced.trim()) : tr.farmers.empty}</Body>
          ) : undefined
        }
        renderItem={({ item }) => (
          <FarmerCard
            farmer={item}
            onPress={() => router.push({ pathname: '/farmers/[id]', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}
