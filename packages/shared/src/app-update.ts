/**
 * Uygulama içi güncelleme (Android APK, KARARLAR 46) — Savran Analiz uygulamasındaki yöntemle aynı:
 * her açılışta GitHub'daki son sürümün "version.json" dosyasına bakılır; telefondaki sürüm numarasından
 * (Android versionCode) büyükse "Güncelle" önerilir, APK indirilir, Android kurulum ekranı açılır.
 * Dosya, GitHub Release'in "son sürüm" bağlantısından okunur (API değil → istek sınırı yok).
 */
export const UPDATE_REPO = 'ramazannsavrann-jpg/savran-arazi-takip';
/** Her zaman en son APK (sitedeki "Android için indir"). */
export const APK_LATEST_URL = `https://github.com/${UPDATE_REPO}/releases/latest/download/savran-arazi-takip.apk`;
export const VERSION_JSON_URL = `https://github.com/${UPDATE_REPO}/releases/latest/download/version.json`;
export const APK_ASSET_NAME = 'savran-arazi-takip.apk';
const APK_URL_PREFIX = `https://github.com/${UPDATE_REPO}/releases/download/`;

export type AvailableUpdate = {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sizeBytes: number | null;
};

/**
 * version.json içeriğinden güncelleme bilgisi. Telefondaki sürüm bilinmiyorsa, yeni sürüm yoksa ya da dosya
 * bozuk/yabancı bir adrese yönlendiriyorsa null.
 */
export function findUpdate(
  versionJson: unknown,
  installedVersionCode: number | null,
): AvailableUpdate | null {
  if (!versionJson || typeof versionJson !== 'object' || installedVersionCode === null) return null;
  const v = versionJson as { versionCode?: unknown; versionName?: unknown; apkUrl?: unknown; size?: unknown };
  const code = typeof v.versionCode === 'number' && Number.isInteger(v.versionCode) ? v.versionCode : null;
  if (code === null || code <= installedVersionCode) return null;
  if (
    typeof v.apkUrl !== 'string' ||
    !v.apkUrl.startsWith(APK_URL_PREFIX) ||
    !v.apkUrl.endsWith(`/${APK_ASSET_NAME}`)
  )
    return null;
  return {
    versionCode: code,
    versionName: typeof v.versionName === 'string' ? v.versionName : '',
    apkUrl: v.apkUrl,
    sizeBytes: typeof v.size === 'number' && v.size > 0 ? v.size : null,
  };
}

/** "64 MB" gibi yaklaşık boyut (tam sayıya yuvarlanır). */
export function formatMegabytes(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return null;
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}
