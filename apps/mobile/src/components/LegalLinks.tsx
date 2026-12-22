import { lang, tr } from '@savran/i18n';
import { KVKK_URL, legalUrl } from '@savran/shared';
import { Linking, View } from 'react-native';
import { TextLink } from './form';

/** Gizlilik politikası, KVKK metni, kullanım koşulları (web sayfaları tarayıcıda açılır). */
export function LegalLinks() {
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  return (
    <View>
      <TextLink title={tr.legal.privacy} onPress={() => open(legalUrl('privacy', lang()))} />
      {lang() === 'tr' ? <TextLink title={tr.legal.kvkk} onPress={() => open(KVKK_URL)} /> : null}
      <TextLink title={tr.legal.terms} onPress={() => open(legalUrl('terms', lang()))} />
    </View>
  );
}
