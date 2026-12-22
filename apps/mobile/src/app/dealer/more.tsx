import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { ScrollView, View } from 'react-native';
import { AccountPanel } from '@/components/AccountPanel';
import { TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { tabBack } from '@/lib/tab-back';

/**
 * Hesabım (eski "Diğer"): giriş yapan kişi, üye no, Çiftçi ekranına geç, Çıkış yap. Katalog, İptal Edilenler, Çalışanlar,
 * Bayi bilgileri, Abonelik, Yazı boyutu soldan açılan menüde (Ramazan, 2026-12-09).
 */
export default function More() {
  const { membership } = useMyDealer();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => tabBack('/dealer/more')}
        label={membership?.dealerName ?? tr.appName}
        title={tr.menu.account}
      />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <AccountPanel dealerRole />
      </ScrollView>
    </View>
  );
}
