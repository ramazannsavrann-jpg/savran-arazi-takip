import { tr } from '@savran/i18n';
import {
  FREQUENT_DAY_OPTIONS,
  FREQUENT_LIMIT_OPTIONS,
  getFrequentSettings,
  setFrequentSettings,
  type FrequentSettings,
} from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Notice, TextLink } from '@/components/form';
import { Text } from '@/components/Text';
import { Body, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { clearFrequentCache } from '@/lib/frequent';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

const DEFAULTS: FrequentSettings = { days: 30, limit: 3 };

/**
 * Ayarlar → Sık kullanılanlar (KARARLAR 70): her çalışan kendisi seçer; dokununca kaydedilir (hesapta saklanır).
 */
export default function FrequentSettingsScreen() {
  const t = tr.frequentSettings;
  const { session, membership } = useMyDealer();
  const userId = session?.user.id;
  const [value, setValue] = useState<FrequentSettings | null>(null);
  const [msg, setMsg] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!userId) return;
    getFrequentSettings(getSupabase(), userId)
      .then(setValue)
      .catch(() => setValue(DEFAULTS));
  }, [userId]);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership || !userId) return <Redirect href="/" />;

  const save = async (next: FrequentSettings) => {
    const prev = value;
    setValue(next);
    setMsg(null);
    const r = await setFrequentSettings(getSupabase(), userId, next);
    if (!r.ok) {
      setValue(prev);
      return setMsg({ kind: 'error', text: t.error });
    }
    clearFrequentCache();
    setMsg({ kind: 'info', text: t.saved });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.settings.title} title={t.title} onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}>
        <Body>{t.intro}</Body>
        {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
        {value ? (
          <>
            <Choice
              label={t.days}
              options={FREQUENT_DAY_OPTIONS.map((d) => ({ v: d, label: t.dayOption(d) }))}
              value={value.days}
              onPick={(d) => void save({ ...value, days: d })}
            />
            <Choice
              label={t.limit}
              options={FREQUENT_LIMIT_OPTIONS.map((n) => ({ v: n, label: t.limitOption(n) }))}
              value={value.limit}
              onPick={(n) => void save({ ...value, limit: n })}
            />
            {value.days !== DEFAULTS.days || value.limit !== DEFAULTS.limit ? (
              <TextLink title={t.reset} onPress={() => void save(DEFAULTS)} align="left" />
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Choice({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { v: number; label: string }[];
  value: number;
  onPick: (v: number) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.row} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = o.v === value;
          return (
            <Pressable
              key={o.v}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onPick(o.v)}
              style={({ pressed }) => [s.opt, on && s.optOn, pressed && { opacity: 0.8 }]}
            >
              <Text style={[s.optText, on && s.optTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily, fontSize: 18, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opt: {
    minHeight: 56,
    minWidth: 96,
    paddingHorizontal: 16,
    borderRadius: sizes.radius,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  optOn: { borderColor: colors.blue, backgroundColor: colors.blue },
  optText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  optTextOn: { color: colors.white },
});
