import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type TextInputProps,
} from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { Icon } from './Icon';
import { TopBand } from './ui';
import { KEYBOARD_BAR, keyboardScroll } from '@/lib/keyboard';

/** Üst bant + klavye açılınca kayan içerik (giriş ekranları). */
export function FormScreen({
  label,
  title,
  subtitle,
  onBack,
  children,
}: {
  label?: string;
  title: string;
  subtitle?: string;
  /** Üstte sabit "‹ Geri" tuşu. */
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={label ?? tr.appName} title={title} subtitle={subtitle} onBack={onBack} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={KEYBOARD_BAR}
      >
        <ScrollView
          contentContainerStyle={{ padding: sizes.screenPadding, gap: 18, paddingBottom: 48 }}
          {...keyboardScroll}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string | null; hint?: string };

/** Büyük yazılı giriş kutusu: etiket üstte, yükseklik 60, yazı 20. */
export function TextField({ label, error, hint, style, ...rest }: FieldProps) {
  // Arama kutusu (returnKeyType="search"): solda büyüteç, yazı varken sağda ✕ temizle (KARARLAR 56).
  const search = rest.returnKeyType === 'search';
  const input = (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor="#7B8794"
      style={[f.input, search && f.searchInput, error ? f.inputError : null, style]}
      {...rest}
    />
  );
  return (
    <View style={{ gap: 6 }}>
      <Text style={f.label}>{label}</Text>
      {search ? (
        <View>
          {input}
          <View style={f.searchIcon} pointerEvents="none">
            <Icon name="search" size={20} color={colors.textSecondary} />
          </View>
          {rest.value ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr.common.clear}
              onPress={() => rest.onChangeText?.('')}
              hitSlop={8}
              style={f.clear}
            >
              <Icon name="close" size={16} color={colors.textSecondary} strokeWidth={2.5} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        input
      )}
      {error ? (
        <Text style={f.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={f.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function EmailField(props: Omit<FieldProps, 'label'> & { label?: string }) {
  return (
    <TextField
      label={props.label ?? tr.auth.email}
      placeholder={tr.auth.emailPlaceholder}
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="emailAddress"
      inputMode="email"
      {...props}
    />
  );
}

/** Şifre kutusu + "Şifreyi göster" düğmesi (yaşlı kullanıcı yazdığını görebilsin). */
export function PasswordField({
  isNew = false,
  ...props
}: Omit<FieldProps, 'label'> & { label?: string; isNew?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <TextField
        label={props.label ?? (isNew ? tr.auth.newPassword : tr.auth.password)}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        textContentType={isNew ? 'newPassword' : 'password'}
        hint={isNew ? tr.auth.passwordHint : undefined}
        {...props}
      />
      <TextLink
        title={visible ? tr.auth.hidePassword : tr.auth.showPassword}
        onPress={() => setVisible((v) => !v)}
        align="left"
      />
    </View>
  );
}

export function CodeField(props: Omit<FieldProps, 'label'>) {
  return (
    <TextField
      label={tr.auth.code}
      placeholder={tr.auth.codePlaceholder}
      keyboardType="number-pad"
      inputMode="numeric"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={7}
      style={{ fontSize: 30, letterSpacing: 8, fontWeight: '800' }}
      {...props}
    />
  );
}

/** Hata (kırmızı) veya bilgi (mavi) kutusu. */
export function Notice({ kind, children }: { kind: 'error' | 'info'; children: ReactNode }) {
  const error = kind === 'error';
  return (
    <View
      accessibilityRole={error ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[
        f.notice,
        { borderColor: error ? '#B42318' : colors.blue, backgroundColor: error ? '#FEF3F2' : '#EAF4FF' },
      ]}
    >
      <Text style={[f.noticeText, { color: error ? '#7A271A' : colors.navy }]}>{children}</Text>
    </View>
  );
}

/** Altı çizili büyük metin düğmesi (en az 48 dp dokunma alanı). */
export function TextLink({
  title,
  onPress,
  align = 'center',
  danger = false,
}: {
  title: string;
  onPress: () => void;
  align?: 'left' | 'center';
  /** Vazgeç / iptal: kırmızı yazı (Ramazan, 2026-12-14). */
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        f.link,
        { alignSelf: align === 'left' ? 'flex-start' : 'center', opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Text style={[f.linkText, danger && { color: colors.danger, fontWeight: '800' }]}>{title}</Text>
    </Pressable>
  );
}

export function OrDivider() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={f.rule} />
      <Text style={f.hint}>{tr.auth.or}</Text>
      <View style={f.rule} />
    </View>
  );
}

const f = StyleSheet.create({
  label: { fontFamily, fontSize: 16, fontWeight: '600', color: colors.text },
  input: {
    fontFamily,
    minHeight: 54,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    borderRadius: sizes.radius,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    fontSize: 18,
    color: colors.text,
  },
  inputError: { borderColor: '#B42318' },
  searchInput: { paddingLeft: 46, paddingRight: 48, borderRadius: 999 },
  searchIcon: { position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' },
  clear: {
    position: 'absolute',
    right: 12,
    top: 13,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { fontFamily, fontSize: 16, fontWeight: '700', color: '#B42318' },
  hint: { fontFamily, fontSize: 16, color: colors.textSecondary },
  notice: { borderWidth: 1.5, borderRadius: sizes.radius, padding: 14 },
  noticeText: { fontFamily, fontSize: 16, fontWeight: '600', lineHeight: 23 },
  link: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 4 },
  linkText: {
    fontFamily,
    fontSize: 17,
    fontWeight: '700',
    color: colors.blue,
  },
  rule: { flex: 1, height: 1, backgroundColor: colors.line },
});
