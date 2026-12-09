import {
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useTextSize } from '@/lib/text-size';

/**
 * Uygulamadaki bütün yazılar buradan geçer: seçilen yazı boyutu (lib/text-size) fontSize ve lineHeight'e uygulanır.
 * react-native'in Text / TextInput'u yerine bunlar kullanılır.
 */
function scaled(style: StyleProp<TextStyle>, scale: number): StyleProp<TextStyle> {
  if (scale === 1) return style;
  const flat = StyleSheet.flatten(style) ?? {};
  return {
    ...flat,
    fontSize: Math.round((flat.fontSize ?? 14) * scale),
    ...(typeof flat.lineHeight === 'number' ? { lineHeight: Math.round(flat.lineHeight * scale) } : null),
  };
}

export function Text(props: TextProps) {
  const { scale } = useTextSize();
  return <RNText {...props} style={scaled(props.style, scale)} />;
}

export function TextInput(props: TextInputProps) {
  const { scale } = useTextSize();
  return <RNTextInput {...props} style={scaled(props.style, scale)} />;
}
