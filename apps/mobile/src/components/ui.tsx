import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes, typography } from '@savran/theme';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { Text } from '@/components/Text';
import { subscriptionView } from '@savran/shared';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDealerStatus } from '@/lib/dealer-status';
import { useDealerMenu } from './DealerMenu';
import { Icon } from './Icon';
import logo from '../../assets/logo-sade.png';

/**
 * Bayi rolünde üst bandın altındaki durum şeridi (Faz 15): askı / abonelik bitti (kırmızı) veya son 7 gün (sarı).
 * Dokununca Abonelik ekranı açılır. Çiftçi rolünde ve normal durumda hiçbir şey göstermez.
 */
function DealerStatusStrip() {
  const { membership, subscription } = useDealerStatus();
  let text: string | null = null;
  let error = true;
  if (membership?.dealerStatus === 'suspended') text = tr.subscription.suspendedBanner;
  else if (subscription) {
    const v = subscriptionView(subscription);
    if (v.state === 'expired') text = tr.subscription.expiredBanner;
    else if (v.state === 'active' && v.endingSoon) {
      text = tr.subscription.endingBanner(v.daysLeft);
      error = false;
    }
  }
  if (!text) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={tr.subscription.title}
      onPress={() => router.push('/dealer-subscription')}
      style={[
        styles.strip,
        { backgroundColor: error ? '#FEF3F2' : '#FFF8E1', borderColor: error ? '#B42318' : '#B54708' },
      ]}
    >
      <Text style={[styles.stripText, { color: error ? '#7A271A' : '#7A2E0E' }]}>{text}</Text>
    </Pressable>
  );
}

/** Lacivert üst bant (TASARIM.md "Üst bant (B)"). */
export function TopBand({
  label,
  title,
  subtitle,
  facts,
  onBack,
}: {
  label?: string;
  title: string;
  subtitle?: string;
  /** Bant altında 3 sütun bilgi (ör. Alan / Durum), solda açık mavi çizgi. */
  facts?: { label: string; value: string }[];
  /**
   * Verilirse bandın en üstünde büyük "‹ Geri" tuşu (Ramazan, 2026-12-08: alışkanlık olarak geri tuşu üstte
   * aranıyor). Bant kaydırılan içeriğin dışında olduğu için sabit kalır.
   */
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const openMenu = useDealerMenu();
  const menu = !onBack && openMenu;
  return (
    <View style={[styles.band, { paddingTop: insets.top + (onBack || menu ? 12 : 20) }]}>
      {menu ? (
        <View style={styles.menuRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr.menu.open}
            onPress={menu}
            hitSlop={8}
            style={({ pressed }) => [styles.back, styles.menuBtn, pressed && { opacity: 0.6 }]}
          >
            <Icon name="menu" size={30} color={colors.white} />
            <Text style={styles.backText}>{tr.menu.open}</Text>
          </Pressable>
          <View
            style={styles.logoWrap}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Image source={logo} style={styles.logo} />
          </View>
        </View>
      ) : null}
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr.common.back}
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.backText}>‹ {tr.common.back}</Text>
        </Pressable>
      ) : null}
      {label ? (
        <Text style={styles.bandLabel} accessibilityRole="text">
          {label.toLocaleUpperCase('tr-TR')}
        </Text>
      ) : null}
      <Text style={styles.bandTitle} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.bandSubtitle}>{subtitle}</Text> : null}
      {facts?.length ? (
        <View style={styles.facts}>
          {facts.map((f) => (
            <View key={f.label} style={styles.fact} accessible accessibilityLabel={`${f.label}: ${f.value}`}>
              <Text style={styles.factLabel}>{f.label.toLocaleUpperCase('tr-TR')}</Text>
              <Text style={styles.factValue}>{f.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <DealerStatusStrip />
    </View>
  );
}

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  hint?: string;
  variant?: 'primary' | 'secondary';
  icon?: ReactNode;
  /** true iken buton pasif ve "Yükleniyor…" yazar (çift dokunmayı önler). */
  busy?: boolean;
};

/** Büyük buton: yükseklik ≥ 62, köşe 14. Ana: mavi dolgu; ikincil: lacivert çerçeve. */
export function BigButton({
  title,
  hint,
  variant = 'primary',
  icon,
  style,
  busy = false,
  disabled,
  ...rest
}: ButtonProps) {
  const primary = variant === 'primary';
  const shown = busy ? tr.common.loading : title;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ? `${shown}. ${hint}` : shown}
      accessibilityState={{ disabled: busy || !!disabled, busy }}
      disabled={busy || disabled}
      style={(state) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        (state.pressed || busy) && { opacity: 0.75 },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {icon}
      <View style={styles.buttonTextWrap}>
        <Text style={[styles.buttonText, { color: primary ? colors.white : colors.navy }]}>{shown}</Text>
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
  facts: { flexDirection: 'row', gap: 12, marginTop: 18 },
  fact: { flex: 1, borderLeftWidth: sizes.bandDivider, borderLeftColor: colors.lightBlue, paddingLeft: 10 },
  factLabel: { ...typography.bandLabel, fontSize: 13, fontFamily, color: colors.bandMuted },
  factValue: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.white, marginTop: 4 },
  menuBtn: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 34, height: 34 },
  // Geri / Menü: yazı gibi değil düğme gibi görünsün (Ramazan, 2026-12-09): açık zemin + beyaz çerçeve.
  back: {
    minHeight: 52,
    minWidth: 104,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  backText: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.white },
  strip: {
    marginTop: 18,
    borderWidth: 2,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  stripText: { fontFamily, fontSize: 17, fontWeight: '700', lineHeight: 24 },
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
