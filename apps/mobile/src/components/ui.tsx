import { colors, fontFamily, sizes, typography } from '@savran/theme';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Lacivert üst bant (TASARIM.md "Üst bant (B)"). */
export function TopBand({ label, title, subtitle }: { label?: string; title: string; subtitle?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.band, { paddingTop: insets.top + 20 }]}>
      {label ? (
        <Text style={styles.bandLabel} accessibilityRole="text">
          {label.toLocaleUpperCase('tr-TR')}
        </Text>
      ) : null}
      <Text style={styles.bandTitle} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.bandSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  hint?: string;
  variant?: 'primary' | 'secondary';
  icon?: ReactNode;
};

/** Büyük buton: yükseklik ≥ 62, köşe 14. Ana: mavi dolgu; ikincil: lacivert çerçeve. */
export function BigButton({ title, hint, variant = 'primary', icon, style, ...rest }: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      style={(state) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        state.pressed && { opacity: 0.85 },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {icon}
      <View style={styles.buttonTextWrap}>
        <Text style={[styles.buttonText, { color: primary ? colors.white : colors.navy }]}>{title}</Text>
        {hint ? (
          <Text style={[styles.buttonHint, { color: primary ? '#DCEBFA' : colors.textSecondary }]}>
            {hint}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.navy,
    paddingHorizontal: sizes.screenPadding + 4,
    paddingBottom: 28,
  },
  bandLabel: {
    ...typography.bandLabel,
    fontFamily,
    color: colors.bandMuted,
    marginBottom: 14,
  },
  bandTitle: {
    ...typography.pageTitle,
    fontFamily,
    color: colors.white,
  },
  bandSubtitle: {
    fontSize: 18,
    fontFamily,
    color: '#DCE6F0',
    marginTop: 6,
  },
  button: {
    minHeight: sizes.buttonHeight + 22,
    borderRadius: sizes.radius,
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  buttonPrimary: {
    backgroundColor: colors.blue,
  },
  buttonSecondary: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
  },
  buttonTextWrap: { flexShrink: 1 },
  buttonText: {
    ...typography.button,
    fontFamily,
    fontSize: 24,
  },
  buttonHint: {
    fontFamily,
    fontSize: 16,
    marginTop: 2,
  },
  body: {
    ...typography.body,
    fontFamily,
    fontSize: 18,
    color: colors.text,
  },
});
