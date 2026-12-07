import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { ScrollView, View } from 'react-native';
import { AccountPanel } from './AccountPanel';
import { Body, TopBand } from './ui';

/** Menü ekranları için yer tutucu. Sonraki fazlarda gerçek ekranlar gelir. */
export function Placeholder({
  label,
  title,
  showAccount = false,
}: {
  label: string;
  title: string;
  showAccount?: boolean;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={label} title={title} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
        <Body>{tr.common.comingSoon}</Body>
        {showAccount ? <AccountPanel /> : null}
      </ScrollView>
    </View>
  );
}
