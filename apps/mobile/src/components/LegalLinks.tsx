import { tr } from '@savran/i18n';
import { LEGAL_URLS } from '@savran/shared';
import { Linking, View } from 'react-native';
import { TextLink } from './form';

/** Gizlilik politikası, KVKK metni, kullanım koşulları (web sayfaları tarayıcıda açılır). */
export function LegalLinks() {
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  return (
    <View>
      <TextLink title={tr.legal.privacy} onPress={() => open(LEGAL_URLS.privacy)} />
      <TextLink title={tr.legal.kvkk} onPress={() => open(LEGAL_URLS.kvkk)} />
      <TextLink title={tr.legal.terms} onPress={() => open(LEGAL_URLS.terms)} />
    </View>
  );
}
