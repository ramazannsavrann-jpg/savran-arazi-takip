import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes } from '@savran/theme';
import { ActivityIndicator, View } from 'react-native';
import { goBack } from '@/lib/back';
import { useOnline } from '@/lib/online';
import { Notice } from './form';
import { Text } from './Text';
import { BigButton, TopBand } from './ui';

/** Bilgi gelene kadar: üstte Geri + "Yükleniyor…"; internet yoksa uyarı + "Tekrar dene" (boş beyaz ekran kalmaz). */
export function LoadingScreen({
  title,
  label,
  failed,
  onRetry,
}: {
  title: string;
  label?: string;
  failed: boolean;
  onRetry: () => void;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand onBack={goBack} label={label} title={title} />
      <LoadingBody failed={failed} onRetry={onRetry} />
    </View>
  );
}

/** Bağlantı ayrıca yoklanır: istekler kendi içinde yeniden denediği için hata 7-8 saniye geç geliyordu. */
export function LoadingBody({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const online = useOnline();
  return failed || !online ? <NoConnection onRetry={onRetry} /> : <Loading />;
}

function Loading() {
  return (
    <View style={{ alignItems: 'center', gap: 12, paddingTop: 40 }}>
      <ActivityIndicator size="large" color={colors.blue} />
      <Text style={{ fontFamily, fontSize: 17, color: colors.textSecondary }}>{tr.common.loading}</Text>
    </View>
  );
}

function NoConnection({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={{ padding: sizes.screenPadding, gap: 16 }}>
      <Notice kind="error">{tr.common.noConnection}</Notice>
      <BigButton title={tr.common.tryAgain} onPress={onRetry} />
    </View>
  );
}

/** Kayıt yok / açılamaz: Geri tuşlu ekran. */
export function MessageScreen({ title, label, text }: { title: string; label?: string; text: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand onBack={goBack} label={label} title={title} />
      <View style={{ padding: sizes.screenPadding }}>
        <Notice kind="error">{text}</Notice>
      </View>
    </View>
  );
}
