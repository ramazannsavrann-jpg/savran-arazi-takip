/* global module, process */
/**
 * app.json'u genişletir. Android push (Firebase/FCM) için google-services.json repoya konmaz (repo herkese
 * açık; içinde Google API anahtarı var): EAS'ta "GOOGLE_SERVICES_JSON" dosya değişkeni olarak saklanır ve
 * derleme sırasında dosya yolu bu değişkenle gelir. Yerelde/CI'da değişken yoksa push'suz derlenir.
 */
// Google Play paketi (EXPO_PUBLIC_STORE=play; eas.json "production"): Play'den dağıtılan uygulama kendini Play dışında
// güncelleyemez → APK kurma izni çıkarılır, uygulama içi güncelleme kapanır (app-update.ts). GitHub APK'sı değişmez.
const PLAY = process.env.EXPO_PUBLIC_STORE === 'play';
const INSTALL = 'android.permission.REQUEST_INSTALL_PACKAGES';
// Şablon ve kütüphanelerin eklediği, uygulamanın kullanmadığı izinler (Play sayfasında görünmesin).
const UNUSED = ['SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'].map(
  (p) => `android.permission.${p}`,
);

module.exports = ({ config }) => ({
  ...config,
  // Web sürümü sitenin alt yolunda yayınlanırken (arazi.aisaasavran.com/uygulama — iPhone testi) taban yol.
  ...(process.env.EXPO_WEB_BASE_URL
    ? { experiments: { ...config.experiments, baseUrl: process.env.EXPO_WEB_BASE_URL } }
    : {}),
  android: {
    ...config.android,
    ...(PLAY
      ? {
          permissions: config.android.permissions.filter((p) => p !== INSTALL),
          blockedPermissions: [...config.android.blockedPermissions, INSTALL, ...UNUSED],
        }
      : {}),
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
  },
});
