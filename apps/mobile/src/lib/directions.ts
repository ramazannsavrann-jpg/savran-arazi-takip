import { tr } from '@savran/i18n';
import { directionsUrls } from '@savran/shared';
import { Alert, Linking, Platform } from 'react-native';

/**
 * Yol tarifi: telefonun harita uygulaması açılır.
 * Android/web: Google Haritalar. iPhone: Apple Haritalar; Google Haritalar yüklüyse seçim sorulur.
 */
export async function openDirections(lat: number, lng: number): Promise<void> {
  const urls = directionsUrls(lat, lng);
  if (Platform.OS !== 'ios') {
    await Linking.openURL(urls.google);
    return;
  }
  const hasGoogle = await Linking.canOpenURL(urls.googleIos).catch(() => false);
  if (!hasGoogle) {
    await Linking.openURL(urls.apple);
    return;
  }
  Alert.alert(tr.fields.chooseMap, undefined, [
    { text: tr.fields.appleMaps, onPress: () => void Linking.openURL(urls.apple) },
    { text: tr.fields.googleMaps, onPress: () => void Linking.openURL(urls.googleIos) },
    { text: tr.farmers.cancel, style: 'cancel' },
  ]);
}
