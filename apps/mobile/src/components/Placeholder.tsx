import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { router } from 'expo-router';
import { View } from 'react-native';
import { clearRole } from '@/lib/role-storage';
import { BigButton, Body, TopBand } from './ui';

/** Faz 0: menü ekranları için yer tutucu. Sonraki fazlarda gerçek ekranlar gelir. */
export function Placeholder({
  label,
  title,
  showRoleChange = false,
}: {
  label: string;
  title: string;
  showRoleChange?: boolean;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={label} title={title} />
      <View style={{ padding: 20, gap: 20 }}>
        <Body>{tr.common.comingSoon}</Body>
        {showRoleChange ? (
          <BigButton
            variant="secondary"
            title={tr.roleSelect.changeRole}
            onPress={async () => {
              await clearRole();
              router.replace('/');
            }}
          />
        ) : null}
      </View>
    </View>
  );
}
