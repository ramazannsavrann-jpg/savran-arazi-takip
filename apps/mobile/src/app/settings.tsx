import { managesDealer } from '@savran/shared';
import { lang, langName, tr } from '@savran/i18n';
import { getFrequentSettings } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLanguage } from '@/lib/language';
import { getSupabase } from '@/lib/supabase';
import { useTextSize } from '@/lib/text-size';
import { goBack } from '@/lib/back';

/**
 * Diğer → Ayarlar (Ramazan, 2026-12-14; KARARLAR 70): Yazı boyutu (telefonda), Sık kullanılanlar (kişisel, hesapta),
 * Harita renkleri (bütün bayi; yalnız sahip görür — Harita ekranındaki "Renkleri ayarla" da durur).
 */
export default function SettingsScreen() {
  const { session, membership } = useMyDealer();
  const { level } = useTextSize();
  const { unit, unitChoice } = useLanguage();
  const [freq, setFreq] = useState<{ days: number; limit: number } | null>(null);
  const userId = session?.user.id;

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      getFrequentSettings(getSupabase(), userId)
        .then(setFreq)
        .catch(() => setFreq(null));
    }, [userId]),
  );

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  const t = tr.settings;
  const rows: { icon: IconName; title: string; hint: string; href: Href }[] = [
    {
      icon: 'text',
      title: t.textSize,
      hint: `${tr.textSize.levels[level]} · ${t.textSizeHint}`,
      href: '/text-size',
    },
    {
      icon: 'language',
      title: t.language,
      hint: `${langName(lang())} · ${t.languageHint}`,
      href: '/language',
    },
    ...(unitChoice
      ? [
          {
            icon: 'leaf' as const,
            title: tr.areaUnit.title,
            hint: `${tr.areaUnit.names[unit]} · ${t.languageHint}`,
            href: '/area-unit' as Href,
          },
        ]
      : []),
    {
      icon: 'clock',
      title: t.frequent,
      hint: t.frequentHint(freq?.days ?? 30, freq?.limit ?? 3),
      href: '/frequent-settings',
    },
    ...(managesDealer(membership.role)
      ? [{ icon: 'map' as const, title: t.mapColors, hint: t.mapColorsHint, href: '/map-colors' as Href }]
      : []),
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership.dealerName} title={t.title} onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 48 }}>
        {rows.map((r) => (
          <Pressable
            key={r.title}
            accessibilityRole="button"
            accessibilityLabel={`${r.title}. ${r.hint}`}
            onPress={() => router.push(r.href)}
            style={({ pressed }) => [s.row, pressed && { opacity: 0.8 }]}
          >
            <View style={s.icon}>
              <Icon name={r.icon} size={24} color={colors.blue} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title}>{r.title}</Text>
              <Text style={s.hint}>{r.hint}</Text>
            </View>
            <Icon name="chevron" size={22} color={colors.textSecondary} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: sizes.radius,
    backgroundColor: colors.card,
    ...shadow,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.text },
  hint: { fontFamily, fontSize: 15, color: colors.textSecondary },
});
