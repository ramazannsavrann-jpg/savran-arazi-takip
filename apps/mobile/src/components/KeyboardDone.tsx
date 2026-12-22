import { tr } from '@savran/i18n';
import { colors, fontFamily, shadow } from '@savran/theme';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet } from 'react-native';
import { Text } from './Text';

/**
 * iPhone klavyesinde (özellikle sayı klavyesinde) kapatma tuşu yok. Klavye açıkken hemen üstünde, sağda
 * "Klavyeyi kapat" düğmesi durur; bütün ekranlarda çalışır. Android'de klavyenin kendi kapatma tuşu var.
 */
export function KeyboardDone() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height > 0 ? <KeyboardDoneButton bottom={height} /> : null;
}

export function KeyboardDoneButton({ bottom }: { bottom: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => Keyboard.dismiss()}
      hitSlop={6}
      style={({ pressed }) => [s.button, { bottom: bottom + 8 }, pressed && { opacity: 0.75 }]}
    >
      <Text style={s.text}>{tr.common.closeKeyboard}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 12,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: colors.navy,
    ...shadow,
  },
  text: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.white },
});
