import { tr } from '@savran/i18n';
import { formatTrDateOfTimestamp, formatTrTimeOfTimestamp } from '@savran/shared';
import { listMyMessages, markMessagesRead, type DealerMessage } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { TextLink } from '@/components/form';
import { Body, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';

/** Çiftçi → Bayi mesajları (Faz 13): en yeni önce; açılınca okundu sayılır. Yeni mesaj canlı gelir. */
export default function Messages() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [items, setItems] = useState<DealerMessage[] | null>(null);

  const load = useCallback(() => {
    listMyMessages(getSupabase())
      .then((list) => {
        setItems(list);
        void markMessagesRead(
          getSupabase(),
          list.filter((m) => !m.readAt).map((m) => m.id),
        );
      })
      .catch(() => setItems((x) => x ?? []));
  }, []);
  useFocusEffect(load);
  const tables = useMemo(() => [{ table: 'notifications', filter: `user_id=eq.${uid}` }], [uid]);
  useLiveTables(uid ? `mesajlar-${uid}` : undefined, tables, load);

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.message.inbox} />
      <FlatList
        data={items ?? []}
        keyExtractor={(m) => m.id}
        ListEmptyComponent={items ? <Body>{tr.message.inboxEmpty}</Body> : undefined}
        renderItem={({ item }) => (
          <View style={[s.card, !item.readAt && s.unread]}>
            <View style={s.top}>
              <Text style={s.dealer}>{item.dealerName}</Text>
              <Text style={s.time}>
                {formatTrDateOfTimestamp(item.createdAt)} {formatTrTimeOfTimestamp(item.createdAt)}
              </Text>
            </View>
            <Text style={s.text}>{item.text}</Text>
          </View>
        )}
        ListFooterComponent={
          <TextLink
            title={tr.common.back}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/farmer/profile'))}
          />
        }
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 8,
  },
  unread: { borderColor: colors.blue, borderWidth: 3 },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  dealer: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.text },
  time: { fontFamily, fontSize: 16, color: colors.textSecondary },
  text: { fontFamily, fontSize: 20, color: colors.text, lineHeight: 28 },
});
