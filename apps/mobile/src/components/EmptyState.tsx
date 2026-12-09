import { colors, fontFamily, shadow } from '@savran/theme';
import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { BigButton } from './ui';

/** Boş liste (KARARLAR 56): simge + tek cümle + isteğe bağlı tek düğme. */
export function EmptyState({
  icon,
  text,
  action,
}: {
  icon: IconName;
  text: string;
  action?: { title: string; onPress: () => void };
}) {
  return (
    <View style={s.box}>
      <View style={s.icon}>
        <Icon name={icon} size={34} color={colors.blue} />
      </View>
      <Text style={s.text}>{text}</Text>
      {action ? (
        <BigButton title={action.title} onPress={action.onPress} style={{ alignSelf: 'stretch' }} />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    ...shadow,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily, fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 23 },
});
