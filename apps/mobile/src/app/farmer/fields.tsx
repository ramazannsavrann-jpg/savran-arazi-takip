import { tr } from '@savran/i18n';
import { listMyFieldsAsFarmer, type MyField } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { FieldCard } from '@/components/FieldCard';
import { Notice } from '@/components/form';
import { TopBand } from '@/components/ui';
import { getSupabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { tabBack } from '@/lib/tab-back';
import { useRetryWhile } from '@/lib/retry';

/** Çiftçi → Arazilerim: bayilerinin kendisi için kaydettiği araziler (yalnız görüntüleme). */
export default function MyFields() {
  const [fields, setFields] = useState<MyField[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    listMyFieldsAsFarmer(getSupabase())
      .then((f) => {
        setFields(f);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useFocusEffect(load);
  useRetryWhile(failed, load);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand onBack={() => tabBack('/farmer/fields')} label={tr.appName} title={tr.farmerTabs.fields} />
      <FlatList
        data={fields ?? []}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={failed ? <Notice kind="error">{tr.fields.errors.network}</Notice> : undefined}
        ListEmptyComponent={fields ? <EmptyState icon="leaf" text={tr.fields.myFieldsEmpty} /> : undefined}
        renderItem={({ item }) => (
          <FieldCard
            field={item}
            extra={item.dealerName ? tr.fields.dealerLine(item.dealerName) : undefined}
          />
        )}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12 }}
      />
    </View>
  );
}
