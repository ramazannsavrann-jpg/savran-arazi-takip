/* global module, process */
/**
 * app.json'u genişletir. Android push (Firebase/FCM) için google-services.json repoya konmaz (repo herkese
 * açık; içinde Google API anahtarı var): EAS'ta "GOOGLE_SERVICES_JSON" dosya değişkeni olarak saklanır ve
 * derleme sırasında dosya yolu bu değişkenle gelir. Yerelde/CI'da değişken yoksa push'suz derlenir.
 */
module.exports = ({ config }) => ({
  ...config,
  // Web sürümü sitenin alt yolunda yayınlanırken (arazi.aisaasavran.com/uygulama — iPhone testi) taban yol.
  ...(process.env.EXPO_WEB_BASE_URL
    ? { experiments: { ...config.experiments, baseUrl: process.env.EXPO_WEB_BASE_URL } }
    : {}),
  android: {
    ...config.android,
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
  },
});
