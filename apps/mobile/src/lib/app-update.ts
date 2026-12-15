import { findUpdate, VERSION_JSON_URL, type AvailableUpdate } from '@savran/shared';
import * as Application from 'expo-application';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

/**
 * Uygulama içi güncelleme (Android, KARARLAR 46). Uygulama açılınca GitHub'daki son sürümün version.json'una bakılır; yeni sürüm
 * varsa APK indirilir ve Android'in kurulum ekranı açılır (Android kullanıcı onayı olmadan kurmaz).
 * Yalnız gerçek Android derlemesinde çalışır; web, iPhone ve geliştirme ortamında hiçbir şey yapmaz.
 */
export async function checkForUpdate(): Promise<AvailableUpdate | null> {
  if (Platform.OS !== 'android' || __DEV__) return null;
  if (process.env.EXPO_PUBLIC_STORE === 'play') return null; // Google Play kendisi günceller (KARARLAR 75)
  const installed = Number(Application.nativeBuildVersion);
  if (!Number.isFinite(installed) || installed <= 0) return null;
  try {
    // Dakikalık ek parametre: aradaki önbellekler eski dosyayı vermesin.
    const res = await fetch(`${VERSION_JSON_URL}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return findUpdate(await res.json(), installed);
  } catch {
    return null; // İnternet yoksa sessizce geç; bir sonraki açılışta yeniden bakılır.
  }
}

const APK_PATH = `${FileSystem.cacheDirectory ?? ''}savran-guncelleme.apk`;

/** APK'yı indirir (ilerleme 0–100) ve kurulum ekranını açar. */
export async function downloadAndInstall(update: AvailableUpdate, onProgress: (percent: number) => void) {
  await FileSystem.deleteAsync(APK_PATH, { idempotent: true });
  const task = FileSystem.createDownloadResumable(update.apkUrl, APK_PATH, {}, (p) => {
    const total = p.totalBytesExpectedToWrite > 0 ? p.totalBytesExpectedToWrite : (update.sizeBytes ?? 0);
    if (total > 0) onProgress(Math.min(100, Math.round((p.totalBytesWritten / total) * 100)));
  });
  const result = await task.downloadAsync();
  if (!result || result.status !== 200) throw new Error('download_failed');
  const contentUri = await FileSystem.getContentUriAsync(result.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}
