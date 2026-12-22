import { tr } from '@savran/i18n';
import { colors, fontFamily, shadow, sizes, typography, entryColors } from '@savran/theme';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { Text } from '@/components/Text';
import { managesDealer, formatDateTr, subscriptionNeededFrom, subscriptionView } from '@savran/shared';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDealerStatus } from '@/lib/dealer-status';
import { Icon } from './Icon';
import logo from '../../assets/logo-sade.png';

/**
 * Bayi rolünde üst bandın altındaki durum şeridi (Faz 15): askı / abonelik bitti (kırmızı) veya son 7 gün (sarı).
 * Dokununca Abonelik ekranı açılır. Çiftçi rolünde ve normal durumda hiçbir şey göstermez.
 */
function DealerStatusStrip() {
  const { membership, subscription } = useDealerStatus();
  const path = usePathname();
  let text: string | null = null;
  let error = true;
  if (membership?.dealerStatus === 'suspended') text = tr.subscription.suspendedBanner;
  else if (subscription) {
    const v = subscriptionView(subscription);
    const needed = subscriptionNeededFrom(subscription);
    const canBuy = managesDealer(membership?.role);
    if (v.state === 'expired')
      text = canBuy ? tr.subscription.expiredBanner : tr.subscription.expiredBannerEmployee;
    else if (needed && canBuy) {
      text = tr.subscription.neededBanner(formatDateTr(needed));
      error = false;
    } else if (v.state === 'active' && v.endingSoon && !subscription.store?.autoRenew) {
      text = tr.subscription.endingBanner(v.daysLeft);
      error = false;
    }
  }
  // Abonelik ekranında durum zaten yazıyor.
  if (!text || path === '/dealer-subscription') return null;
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

/**
 * Üst alan (KARARLAR 56): açık zemin, küçük üst satır (logo + bayi adı), büyük başlık, gri alt satır, bilgi hapları.
 * onBack verilirse en üstte çerçeveli "‹ Geri" düğmesi (Ramazan: geri tuşu üstte, düğme gibi görünsün).
 * Kaydırılan içeriğin dışında olduğu için sabit kalır.
 */
export function TopBand({
  label,
  title,
  subtitle,
  facts,
  onBack,
  right,
}: {
  label?: string;
  title: string;
  subtitle?: string;
  /** Başlığın altında bilgi hapları (ör. Tarih 9.12.2026 · Alan 5,5 dekar); dar ekranda alt satıra geçer, kelime bölünmez. */
  facts?: { label: string; value: string }[];
  onBack?: () => void;
  /** Başlık satırının sağında küçük öğe (ör. durum hapı). */
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.band, { paddingTop: insets.top + 12 }]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr.common.back}
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
        >
          <Icon name="back" size={22} color={colors.navy} />
          <Text style={styles.backText}>{tr.common.back}</Text>
        </Pressable>
      ) : null}
      {label ? (
        <View style={styles.labelRow}>
          {!onBack ? <Image source={logo} style={styles.logo} accessibilityIgnoresInvertColors /> : null}
          <Text style={styles.bandLabel} numberOfLines={1}>
            {label}
          </Text>
        </View>
      ) : null}
      <View style={styles.titleRow}>
        <Text style={[styles.bandTitle, { flex: 1 }]} accessibilityRole="header">
          {title}
        </Text>
        {right}
      </View>
      {subtitle ? <Text style={styles.bandSubtitle}>{subtitle}</Text> : null}
      {facts?.length ? (
        <View style={styles.facts}>
          {facts.map((f) => (
            <View key={f.label} style={styles.fact} accessible accessibilityLabel={`${f.label}: ${f.value}`}>
              <Text style={styles.factLabel}>{f.label}</Text>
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
  /** cancel: Vazgeç / iptal — beyaz zemin, kırmızı çerçeve ve yazı (Ramazan, 2026-12-14). */
  variant?: 'primary' | 'secondary' | 'cancel' | 'whatsapp';
  icon?: ReactNode;
  /** Sağda ok (›): "buna dokun, bir yere gider" hissi (rol seçimi, ekran geçişi). */
  chevron?: boolean;
  /** true iken buton pasif ve "Yükleniyor…" yazar (çift dokunmayı önler). */
  busy?: boolean;
};

/** Büyük buton: yükseklik ≥ 56, köşe 16. Ana: mavi dolgu + gölge; ikincil: beyaz, ince çerçeve. */
export function BigButton({
  title,
  hint,
  variant = 'primary',
  icon,
  chevron = false,
  style,
  busy = false,
  disabled,
  ...rest
}: ButtonProps) {
  const primary = variant === 'primary' || variant === 'whatsapp';
  const shown = busy ? tr.common.loading : title;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ? `${shown}. ${hint}` : shown}
      accessibilityState={{ disabled: busy || !!disabled, busy }}
      disabled={busy || disabled}
      style={(state) => [
        styles.button,
        !hint && !icon && { justifyContent: 'center' },
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        variant === 'whatsapp' && { backgroundColor: entryColors.farmer },
        variant === 'cancel' && { borderColor: colors.danger, borderWidth: 2 },
        (state.pressed || busy) && { opacity: 0.75 },
        // Pasif düğme gri: "Önce gübre seçin" basılabilir sanılıyordu (müşteri gözüyle inceleme, 2026-12-15).
        disabled && !busy && primary && { backgroundColor: '#C9D1DB', shadowOpacity: 0, elevation: 0 },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {icon}
      <View style={styles.buttonTextWrap}>
        <Text
          style={[
            styles.buttonText,
            { color: primary ? colors.white : variant === 'cancel' ? colors.danger : colors.navy },
            disabled && !busy && primary && { color: '#4A5563' },
            variant === 'cancel' && { fontWeight: '800' },
            !hint && !icon && { textAlign: 'center' },
          ]}
        >
          {shown}
        </Text>
        {hint ? (
          <Text style={[styles.buttonHint, { color: primary ? '#DCEBFA' : colors.textSecondary }]}>
            {hint}
          </Text>
        ) : null}
      </View>
      {chevron ? (
        <View style={{ marginLeft: 'auto' }}>
          <Icon name="chevron" size={24} color={primary ? colors.white : colors.navy} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.page,
    paddingHorizontal: sizes.screenPadding,
    paddingBottom: 14,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  logo: { width: 26, height: 26 },
  bandLabel: { ...typography.bandLabel, fontFamily, color: colors.textSecondary, flexShrink: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bandTitle: {
    ...typography.pageTitle,
    fontFamily,
    color: colors.text,
    letterSpacing: -0.4,
  },
  bandSubtitle: {
    fontSize: 16,
    fontFamily,
    color: colors.textSecondary,
    marginTop: 4,
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  fact: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...shadow,
  },
  factLabel: { fontFamily, fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  factValue: { fontFamily, fontSize: 15, fontWeight: '800', color: colors.text },
  // Geri: çerçeveli düğme (Ramazan, 2026-12-09: yazı gibi değil düğme gibi görünsün).
  back: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 10,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 12,
    // Ramazan (2026-12-14): geri düğmesi belli olsun → açık mavi zemin, mavi çerçeve (Kaydet ile karışmasın diye dolu değil).
    borderWidth: 2,
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft,
  },
  backText: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.navy },
  strip: {
    marginTop: 12,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  stripText: { fontFamily, fontSize: 17, fontWeight: '700', lineHeight: 24 },
  button: {
    minHeight: sizes.buttonHeight,
    borderRadius: sizes.radius,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  buttonPrimary: {
    backgroundColor: colors.blue,
    shadowColor: colors.blue,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buttonSecondary: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    ...shadow,
  },
  buttonTextWrap: { flexShrink: 1 },
  buttonText: {
    ...typography.button,
    fontFamily,
    fontSize: 19,
  },
  buttonHint: {
    fontFamily,
    fontSize: 14,
    marginTop: 2,
  },
  body: {
    ...typography.body,
    fontFamily,
    fontSize: 18,
    color: colors.text,
  },
});
