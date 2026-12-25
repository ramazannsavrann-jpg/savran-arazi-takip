import { tr, type HelpItem } from '@savran/i18n';
import { helpVideoUrl, HOME_COUNTRY, type HelpVideoRole } from '@savran/shared';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth, useMyDealer } from '@/lib/auth';
import { usePesticidesShown } from '@/lib/pesticides-shown';
import { HOME } from '@/lib/routes';

/**
 * Yardım (ISTEKLER 41): bayide Diğer, çiftçide Profil. Her rol yalnız kendi sorularını görür; soruya dokununca cevap
 * altında açılır (aynı anda bir tane). Metinler packages/i18n/src/help.json — sitedeki /destek de oradan üretilir.
 */
export default function HelpScreen() {
  const { session, role } = useAuth();
  const [open, setOpen] = useState<string | null>(null);
  const pesticides = usePesticidesShown();
  const { membership } = useMyDealer();
  if (session === undefined) return null;
  if (!session) return <Redirect href="/" />;
  const t = tr.help;
  const farmer = role === 'farmer';
  // İlaç Bilgisi soruları ve Türkçe kullanım videosu yalnız Türkiye'de (KARARLAR 84, 116).
  const home = !farmer && membership ? membership.country === HOME_COUNTRY : pesticides;
  const sections = (farmer ? t.farmer : t.dealer).filter((x) => !x.homeOnly || home);
  const side: HelpVideoRole = farmer ? 'farmer' : 'dealer';
  const video = home && sections.some((x) => x.items.some((i) => i.video !== undefined));
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={tr.appName}
        title={t.title}
        subtitle={t.subtitle}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace(HOME[farmer ? 'farmer' : 'dealer'])
        }
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 48 }}>
        {video ? (
          <BigButton
            title={t.videoTitle}
            hint={t.videoHint}
            icon={<Icon name="play" size={30} color={colors.white} />}
            onPress={() => openVideo(side)}
            style={{ marginBottom: 10 }}
          />
        ) : null}
        {sections.map((sec) => (
          <View key={sec.title} style={{ gap: 10, marginBottom: 10 }}>
            <Text style={s.section} accessibilityRole="header">
              {sec.title}
            </Text>
            {sec.items.map((item) => (
              <Question
                key={item.q}
                item={item}
                video={video ? side : null}
                open={open === item.q}
                onPress={() => setOpen((q) => (q === item.q ? null : item.q))}
              />
            ))}
          </View>
        ))}
        <View style={[s.card, { padding: 16, gap: 10 }]}>
          <Text style={s.question}>{t.contactTitle}</Text>
          <Text style={s.body}>{t.contactText}</Text>
          <Text style={[s.body, { fontWeight: '700' }]} selectable>
            {t.email}
          </Text>
          <BigButton
            variant="secondary"
            title={t.emailButton}
            onPress={() => void Linking.openURL(`mailto:${t.email}`).catch(() => undefined)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const openVideo = (role: HelpVideoRole, second?: number) =>
  void Linking.openURL(helpVideoUrl(role, second)).catch(() => undefined);

function Question({
  item,
  video,
  open,
  onPress,
}: {
  item: HelpItem;
  video: HelpVideoRole | null;
  open: boolean;
  onPress: () => void;
}) {
  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        style={({ pressed }) => [s.head, pressed && { opacity: 0.7 }]}
      >
        <Text style={[s.question, { flex: 1 }, open && { color: colors.blue }]}>{item.q}</Text>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={24} color={open ? colors.blue : colors.textSecondary} />
        </View>
      </Pressable>
      {open ? (
        <View style={s.answer}>
          {item.text ? <Text style={s.body}>{item.text}</Text> : null}
          {item.steps?.map((step, i) => (
            <View key={step} style={s.step}>
              <Text style={s.no}>{`${i + 1}.`}</Text>
              <Text style={[s.body, { flex: 1 }]}>{step}</Text>
            </View>
          ))}
          {item.note ? (
            <View style={s.note}>
              <Text style={s.noteText}>{item.note}</Text>
            </View>
          ) : null}
          {video && item.video !== undefined ? (
            <BigButton
              variant="secondary"
              title={tr.help.videoWatch}
              icon={<Icon name="play" size={26} color={colors.blue} />}
              onPress={() => openVideo(video, item.video)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  section: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: sizes.radius, ...shadow },
  head: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  question: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text, lineHeight: 26 },
  answer: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  step: { flexDirection: 'row', gap: 8 },
  no: { fontFamily, fontSize: 18, fontWeight: '800', color: colors.blue, lineHeight: 26, minWidth: 24 },
  body: { fontFamily, fontSize: 18, color: colors.text, lineHeight: 26 },
  note: { backgroundColor: colors.blueSoft, borderRadius: 12, padding: 12 },
  noteText: { fontFamily, fontSize: 17, color: colors.navy, lineHeight: 24 },
});
