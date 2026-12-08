import { whatsAppUrl } from '@savran/shared';
import { Linking, Platform, Share } from 'react-native';

export type ShareOutcome = 'whatsapp' | 'system' | 'failed';

/**
 * Hazır metni WhatsApp'ta açar; numara verilmez, bayi kişiyi kendi rehberinden seçer
 * (WhatsApp ve WhatsApp Business ikisi de `whatsapp://` adresini açar).
 * WhatsApp yoksa / açılamazsa sistem paylaşım menüsü (KARARLAR varsayılanları).
 * Web'de wa.me (WhatsApp Web veya telefondaki uygulama).
 */
export async function openWhatsApp(text: string): Promise<ShareOutcome> {
  if (Platform.OS === 'web') {
    const w =
      typeof window !== 'undefined'
        ? window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
        : null;
    return w ? 'whatsapp' : 'failed';
  }
  try {
    await Linking.openURL(whatsAppUrl(text));
    return 'whatsapp';
  } catch {
    try {
      await Share.share({ message: text });
      return 'system';
    } catch {
      return 'failed';
    }
  }
}
