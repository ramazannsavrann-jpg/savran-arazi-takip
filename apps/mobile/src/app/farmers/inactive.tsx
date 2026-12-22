import { tr } from '@savran/i18n';
import { listFarmers, type Farmer } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { FarmerCard } from '@/components/FarmerCard';
import { Notice } from '@/components/form';
import { TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

/** Diğer → Pasif çiftçiler (ISTEKLER 31): pasife alınanlar; dokununca detay, oradan "Aktif yap". */
export default function InactiveFarmers() {
  const { membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [farmers, setFarmers] = useState<Farmer[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (!dealerId) return;
    listFarmers(getSupabase(), dealerId, '', { inactive: true })
      .then((list) => {
        setFarmers(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId]);
  useFocusEffect(load);
  useLiveTable(dealerId && `pasif-ciftciler-${dealerId}`, 'farmers', `dealer_id=eq.${dealerId}`, load);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={membership?.dealerName ?? tr.appName}
        title={tr.farmers.inactiveTitle}
        subtitle={tr.farmers.inactiveHint}
        onBack={goBack}
      />
      <FlatList
        data={farmers ?? []}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={failed ? <Notice kind="error">{tr.farmers.errors.network}</Notice> : undefined}
        ListEmptyComponent={farmers ? <EmptyState icon="users" text={tr.farmers.inactiveEmpty} /> : undefined}
        renderItem={({ item }) => (
          <FarmerCard
            farmer={item}
            onPress={() => router.push({ pathname: '/farmers/[id]', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
      />
    </View>
  );
}
