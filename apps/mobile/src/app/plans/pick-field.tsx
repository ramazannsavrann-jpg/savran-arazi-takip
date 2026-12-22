import { tr } from '@savran/i18n';
import { listFarmers, listFieldsByFarmer, type Farmer, type Field } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { FarmerCard } from '@/components/FarmerCard';
import { FieldCard } from '@/components/FieldCard';
import { Notice, TextField } from '@/components/form';
import { BigButton, Body, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';
import { keyboardList } from '@/lib/keyboard';
import { LoadingBody } from '@/components/LoadingScreen';
import { useRetryWhile } from '@/lib/retry';

/**
 * Planlar / Özet → "Yeni gübreleme planı" (Ramazan, 2026-12-08): önce müşteri (çiftçi) seçilir; tek arazisi varsa
 * doğrudan plan yazma açılır, birden çoksa hangi arazi (ör. Domates serası / Biber serası) seçilir.
 */
export default function NewPlanPicker() {
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [farmers, setFarmers] = useState<Farmer[] | null>(null);
  const [farmer, setFarmer] = useState<Farmer | null>(null);
  const [fields, setFields] = useState<Field[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [fieldsFailed, setFieldsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  /** Arazi listesi bu çiftçi için gösterildi (ilk dokunuşta chooseFarmer yükler). */
  const listed = useRef(false);
  const latest = useLatest();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!dealerId) return;
    latest(listFarmers(getSupabase(), dealerId, debounced))
      .then((list) => {
        setFarmers(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [dealerId, debounced, latest, attempt]);
  const retryFarmers = useCallback(() => setAttempt((n) => n + 1), []);
  useRetryWhile(failed && !farmer, retryFarmers);

  // Arazi eklenip dönülünce liste tazelenir ("henüz arazisi yok" yazısı kalıyordu; 2026-12-22).
  const farmerId = farmer?.id;
  const loadFields = useCallback(() => {
    if (!farmerId) return;
    listFieldsByFarmer(getSupabase(), farmerId)
      .then((list) => {
        setFields(list);
        setFieldsFailed(false);
      })
      .catch(() => setFieldsFailed(true));
  }, [farmerId]);
  useFocusEffect(
    useCallback(() => {
      if (listed.current) loadFields();
    }, [loadFields]),
  );
  useRetryWhile(fieldsFailed && !!farmer, loadFields);

  // push (replace değil): plan ekranında geri basınca bu seçime dönülür (Ramazan, 2026-12-14).
  const openPlan = (fieldId: string) =>
    router.push({ pathname: '/plans/new', params: { fieldId, from: 'pick' } });

  const chooseFarmer = async (f: Farmer) => {
    listed.current = false;
    setFarmer(f);
    setFields(null);
    setFieldsFailed(false);
    try {
      const list = await listFieldsByFarmer(getSupabase(), f.id);
      if (list.length === 1) {
        // Tek arazi: doğrudan plan; geri basınca "Hangi müşteri?" gelsin (boş "Hangi arazi?" değil).
        setFarmer(null);
        return openPlan(list[0]!.id);
      }
      listed.current = true;
      setFields(list);
    } catch {
      listed.current = true;
      setFieldsFailed(true);
    }
  };

  // Telefonun geri tuşu: "Hangi arazi?" → "Hangi müşteri?" (Planlar'a atmaz; Ramazan, 2026-12-14).
  usePreventRemove(!!farmer, () => {
    setFarmer(null);
    setFields(null);
  });

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  // --- 2) Birden çok arazi: hangisi? ------------------------------------------------------------------
  if (farmer) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand
          label={farmer.fullName}
          title={tr.plan.pickField}
          subtitle={tr.plan.pickFieldHint}
          onBack={() => {
            setFarmer(null);
            setFields(null);
          }}
        />
        {fields ? null : <LoadingBody failed={fieldsFailed} onRetry={loadFields} />}
        <FlatList
          data={fields ?? []}
          keyExtractor={(f) => f.id}
          ListEmptyComponent={
            fields ? (
              <View style={{ gap: 12 }}>
                <Body>{tr.fields.empty}</Body>
                <BigButton
                  title={tr.fields.add}
                  onPress={() => router.push({ pathname: '/fields/new', params: { farmerId: farmer.id } })}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => <FieldCard field={item} onPress={() => openPlan(item.id)} />}
          contentContainerStyle={{ padding: sizes.screenPadding, gap: 10, paddingBottom: 40 }}
        />
      </View>
    );
  }

  // --- 1) Müşteri seçimi ----------------------------------------------------------------------------
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={membership.dealerName}
        title={tr.plan.pickFarmer}
        subtitle={tr.plan.pickFarmerHint}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
      />
      <FlatList
        data={farmers ?? []}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 4 }}>
            <TextField
              label={tr.farmers.search}
              placeholder={tr.farmers.searchPlaceholder}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            {/* Kayıtsız çiftçi: listenin en üstünde (Ramazan, 2026-12-13) */}
            <Pressable
              accessibilityRole="button"
              accessibilityHint={tr.plan.guest.optionHint}
              onPress={() => router.push({ pathname: '/plans/new', params: { guest: '1', from: 'pick' } })}
              style={({ pressed }) => [s.guest, pressed && { opacity: 0.8 }]}
            >
              <Text style={s.guestTitle}>{tr.plan.guest.option}</Text>
              <Text style={s.guestHint}>{tr.plan.guest.optionHint}</Text>
            </Pressable>
            {failed ? <Notice kind="error">{tr.farmers.errors.network}</Notice> : null}
          </View>
        }
        ListEmptyComponent={
          farmers ? (
            debounced.trim() ? (
              <Body>{tr.farmers.noResult(debounced.trim())}</Body>
            ) : (
              <View style={{ gap: 12 }}>
                <Body>{tr.farmers.empty}</Body>
                <BigButton title={tr.farmers.add} onPress={() => router.replace('/farmers/new')} />
              </View>
            )
          ) : undefined
        }
        renderItem={({ item }) => <FarmerCard farmer={item} onPress={() => void chooseFarmer(item)} />}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 10, paddingBottom: 40 }}
        {...keyboardList}
      />
    </View>
  );
}

const s = StyleSheet.create({
  guest: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    borderWidth: 2,
    borderColor: colors.blue,
    borderStyle: 'dashed',
    padding: 16,
    gap: 4,
    minHeight: sizes.minTouch + 20,
    justifyContent: 'center',
  },
  guestTitle: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.blue },
  guestHint: { fontFamily, fontSize: 15, color: colors.textSecondary },
});
