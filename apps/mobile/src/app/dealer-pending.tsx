import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { AccountPanel } from '@/components/AccountPanel';
import { Notice } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';

/** Bayi girişi yapıldı ama hesap bir bayiye bağlı değil (bayi başvurusu Faz 3'te). */
export default function DealerPending() {
  const { session } = useAuth();
  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.dealerPending.title} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <Notice kind="info">{tr.dealerPending.body}</Notice>
        <BigButton title={tr.dealerPending.retry} onPress={() => router.replace('/dealer/plans')} />
        <AccountPanel />
      </ScrollView>
    </View>
  );
}
