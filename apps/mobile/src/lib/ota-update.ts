import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

/**
 * Otomatik güncelleme (EAS Update; KARARLAR 85). Uygulama açılınca yeni bir güncelleme var mı bakılır; varsa indirilir ve
 * açılışın ilk saniyelerindeyse (hareketli açılış sürerken) uygulama hemen yeni sürümle yeniden başlar. İndirme geç
 * biterse (yavaş internet) kullanıcının işi bölünmez: güncelleme bir sonraki açılışta kendiliğinden devreye girer.
 * Yalnız gerçek derlemede çalışır; web ve geliştirme ortamında hiçbir şey yapmaz. Hata olursa sessizce geçer.
 */
const APPLY_NOW_WINDOW_MS = 8000;

export async function applyOtaUpdateOnLaunch(): Promise<void> {
  if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) return;
  const started = Date.now();
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) return;
    const fetched = await Updates.fetchUpdateAsync();
    if (fetched.isNew && Date.now() - started < APPLY_NOW_WINDOW_MS) {
      await Updates.reloadAsync();
    }
  } catch {
    // İnternet yok ya da sunucu cevap vermedi: bir sonraki açılışta yeniden denenir.
  }
}
