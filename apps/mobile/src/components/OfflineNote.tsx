import { tr } from '@savran/i18n';
import { colors, fontFamily } from '@savran/theme';
import { StyleSheet } from 'react-native';
import { Text } from './Text';

/** Kapalı düğmenin altında "İnternet bağlantısı gerekli" (Satışlarım yalnız çevrimiçi; ISTEKLER 32). */
export function OfflineNote({ online }: { online: boolean }) {
  if (online) return null;
  return (
    <Text style={s.text} accessibilityLiveRegion="polite">
      {tr.sales.needOnline}
    </Text>
  );
}

const s = StyleSheet.create({
  text: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.danger, textAlign: 'center' },
});
