import { lang } from '@savran/i18n';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** Ad soyaddan baş harfler: "Mehmet Yılmaz" → "MY". */
export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')
  ).toLocaleUpperCase(lang());
}

/** Baş harf yuvarlağı ya da simge kutusu. */
export function Lead({
  name,
  icon,
  tint = colors.blue,
}: {
  name?: string | null;
  icon?: IconName;
  tint?: string;
}) {
  return (
    <View style={[s.lead, icon ? s.leadIcon : null]}>
      {icon ? <Icon name={icon} size={22} color={tint} /> : <Text style={s.leadText}>{initials(name)}</Text>}
    </View>
  );
}

/**
 * Liste satırı kartı (KARARLAR 56): solda baş harf/simge, ortada başlık + alt satırlar, sağda ek (saat/durum) ve "›".
 * Bütün kart dokunulabilir.
 */
export function ListCard({
  lead,
  title,
  lines,
  right,
  footer,
  onPress,
  accessibilityLabel,
}: {
  lead?: ReactNode;
  title: string;
  lines?: (string | null | undefined | false | ReactNode)[];
  right?: ReactNode;
  footer?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { backgroundColor: colors.blueSoft }]}
    >
      {lead}
      <View style={s.body}>
        <Text style={s.title} numberOfLines={2}>
          {title}
        </Text>
        {(lines ?? []).filter(Boolean).map((l, i) =>
          typeof l === 'string' ? (
            <Text key={i} style={s.line}>
              {l}
            </Text>
          ) : (
            <View key={i}>{l}</View>
          ),
        )}
        {footer}
      </View>
      {right ? <View style={s.right}>{right}</View> : null}
      {onPress ? <Icon name="chevron" size={20} color={colors.blue} /> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
  },
  lead: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadIcon: { borderRadius: 14 },
  leadText: { fontFamily, fontSize: 16, fontWeight: '800', color: colors.blue },
  body: { flex: 1, gap: 3 },
  title: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  line: { fontFamily, fontSize: 15, color: colors.textSecondary },
  right: { alignItems: 'flex-end', gap: 6 },
});
