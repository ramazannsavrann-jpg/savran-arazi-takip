import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth, useDealerMemberships } from '@/lib/auth';
import { useOnline } from '@/lib/online';
import { retryConnection } from '@/lib/retry';
import { LoadingBody } from './LoadingScreen';
import { TopBand } from './ui';

/** Bu süreden kısa yüklemede hiçbir şey gösterilmez (titreme olmasın). */
const SHOW_AFTER_MS = 900;

/**
 * Bayi/çalışan girişinde üyelik bilgisi gelene kadar ekranların üstünde durur: önce "Yükleniyor…", internet yoksa uyarı
 * ve "Tekrar dene". Bilgi gelince kendiliğinden kalkar. (Önceden boş ekran, sonra yanlışlıkla kayıt formu çıkıyordu.)
 */
export function ConnectionGate() {
  const { session, role } = useAuth();
  const userId = role === 'dealer' ? session?.user.id : undefined;
  const { memberships, failed } = useDealerMemberships(userId);
  const waiting = !!userId && memberships === undefined;
  return waiting ? <Waiting failed={failed} /> : null;
}

function Waiting({ failed }: { failed: boolean }) {
  const [slow, setSlow] = useState(false);
  // Bir kez hata olduysa yeniden denerken uyarı kaybolup gelmesin.
  const [everFailed, setEverFailed] = useState(false);
  const online = useOnline();
  if ((failed || !online) && !everFailed) setEverFailed(true);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  if (!slow && !everFailed) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.page }]}>
      <TopBand label={tr.appName} title={everFailed ? tr.common.noConnectionTitle : tr.common.loading} />
      <LoadingBody failed={everFailed} onRetry={retryConnection} />
    </View>
  );
}
