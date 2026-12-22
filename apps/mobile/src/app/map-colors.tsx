import { tr } from '@savran/i18n';
import {
  managesDealer,
  DEFAULT_VISIT_SETTINGS,
  VISIT_PALETTE,
  VISIT_TONES,
  validVisitDays,
  visitToneRange,
  type VisitSettings,
  type VisitTone,
} from '@savran/shared';
import { getVisitSettings, updateVisitSettings } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '@/components/Text';
import { FormScreen, Notice } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { dealerErrorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/**
 * Hesabım → Harita renkleri (yalnız bayi sahibi; Ramazan, 2026-12-13).
 * 4 durum; sahip yalnız iki gün sınırını yazar, sonraki rengin başlangıcı kendiliğinden (sınır + 1).
 * Renk, noktaya dokununca açılan hazır listeden seçilir (yeşil/turuncu yok).
 */
export default function MapColorsScreen() {
  const t = tr.map.colors;
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [vs, setVs] = useState<VisitSettings | null>(null);
  const [recent, setRecent] = useState('');
  const [warn, setWarn] = useState('');
  const [picking, setPicking] = useState<VisitTone | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dealerId) return;
    getVisitSettings(getSupabase(), dealerId).then((v) => {
      setVs(v);
      setRecent(String(v.recentDays));
      setWarn(String(v.warnDays));
    });
  }, [dealerId]);

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership || !managesDealer(membership.role)) return <Redirect href="/dealer/more" />;
  if (!vs) return null;

  const r = Number.parseInt(recent, 10);
  const w = Number.parseInt(warn, 10);
  const daysOk = validVisitDays(r, w);
  // Ekrandaki aralıklar yazarken anında güncellenir (geçersizse son geçerli değer)
  const shown: VisitSettings = daysOk ? { ...vs, recentDays: r, warnDays: w } : vs;

  const setColor = (tone: VisitTone, color: string) => {
    setVs({ ...vs, colors: { ...vs.colors, [tone]: color } });
    setPicking(null);
  };

  const save = async () => {
    setMessage(null);
    if (!daysOk) return setMessage({ kind: 'error', text: t.invalidDays });
    if (new Set(Object.values(vs.colors)).size < VISIT_TONES.length) {
      return setMessage({ kind: 'error', text: t.sameColor });
    }
    if (!dealerId) return;
    setBusy(true);
    const res = await updateVisitSettings(getSupabase(), dealerId, shown);
    setBusy(false);
    if (res.ok) setVs(shown);
    setMessage(
      res.ok ? { kind: 'info', text: t.saved } : { kind: 'error', text: dealerErrorText(res.error) },
    );
  };

  const reset = () => {
    setVs(DEFAULT_VISIT_SETTINGS);
    setRecent(String(DEFAULT_VISIT_SETTINGS.recentDays));
    setWarn(String(DEFAULT_VISIT_SETTINGS.warnDays));
    setPicking(null);
    setMessage(null);
  };

  const dayInput = (tone: VisitTone) => {
    if (tone === 'recent' || tone === 'warn') {
      const value = tone === 'recent' ? recent : warn;
      const onChange = tone === 'recent' ? setRecent : setWarn;
      const from = tone === 'recent' ? 0 : shown.recentDays + 1;
      return (
        <View style={s.days}>
          <Text style={s.sub}>{`${from} –`}</Text>
          <TextInput
            accessibilityLabel={tone === 'recent' ? t.recentDays : t.warnDays}
            value={value}
            onChangeText={(v) => onChange(v.replace(/[^0-9]/g, '').slice(0, 3))}
            keyboardType="number-pad"
            inputMode="numeric"
            style={s.input}
          />
          <Text style={s.sub}>{t.days}</Text>
        </View>
      );
    }
    const range = visitToneRange(tone, shown);
    return range ? (
      <View style={s.days}>
        <Text style={s.sub}>{tr.map.rangeUp(range[0])}</Text>
      </View>
    ) : null;
  };

  return (
    <FormScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/map'))}
      label={membership.dealerName}
      title={t.title}
    >
      <Text style={s.lead}>{t.subtitle}</Text>
      {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
      <View style={s.card}>
        {VISIT_TONES.map((tone, i) => (
          <View key={tone} style={[s.row, i > 0 && s.rowLine]}>
            <View style={s.rowTop}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.pickColor(tr.map.tones[tone])}
                onPress={() => setPicking(picking === tone ? null : tone)}
                hitSlop={8}
                style={[s.dot, { backgroundColor: vs.colors[tone] }]}
              />
              <Text style={s.name}>{tr.map.tones[tone]}</Text>
            </View>
            {dayInput(tone)}
            {picking === tone ? (
              <View style={s.palette} accessibilityRole="radiogroup">
                {VISIT_PALETTE.map((c) => (
                  <Pressable
                    key={c}
                    accessibilityRole="radio"
                    accessibilityLabel={t.colorNames[c] ?? c}
                    accessibilityState={{ checked: vs.colors[tone] === c }}
                    onPress={() => setColor(tone, c)}
                    style={[s.swatch, { backgroundColor: c }, vs.colors[tone] === c && s.swatchOn]}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ))}
      </View>
      <Text style={s.hint}>{t.hint}</Text>
      <BigButton title={t.save} onPress={save} busy={busy} />
      <BigButton variant="secondary" title={t.reset} onPress={reset} />
    </FormScreen>
  );
}

const s = StyleSheet.create({
  lead: { fontFamily, fontSize: 17, color: colors.textSecondary },
  card: { backgroundColor: colors.card, ...shadow, borderRadius: sizes.radius, paddingHorizontal: 14 },
  row: { paddingVertical: 14, gap: 8 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: colors.white, ...shadow },
  name: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.text, flexShrink: 1 },
  days: { flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 46 },
  sub: { fontFamily, fontSize: 17, color: colors.textSecondary, flexShrink: 0 },
  input: {
    fontFamily,
    fontSize: 20,
    fontWeight: '800',
    color: colors.blue,
    borderWidth: 2,
    borderColor: colors.blue,
    borderRadius: 10,
    width: 76,
    flexGrow: 0,
    minHeight: sizes.minTouch,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginLeft: 46, marginTop: 4 },
  swatch: { width: 40, height: 40, borderRadius: 20 },
  swatchOn: { borderWidth: 4, borderColor: colors.text },
  hint: { fontFamily, fontSize: 15, color: colors.textSecondary },
});
