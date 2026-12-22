import { tr } from '@savran/i18n';
import {
  getFarmer,
  listFieldsByFarmer,
  setFarmerActive,
  type Farmer,
  type Field,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { FieldCard } from '@/components/FieldCard';
import { LinkCard } from '@/components/LinkCard';
import { Notice } from '@/components/form';
import { ConfirmDialog, Toast } from '@/components/Overlay';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/** Çiftçi detayı: bilgiler, Uygulamaya bağla (kod / QR), Düzenle, araziler, tek düğme Pasife al / Aktif yap (ISTEKLER 31). */
export default function FarmerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [farmer, setFarmer] = useState<Farmer | null | undefined>(undefined);
  const [fields, setFields] = useState<Field[]>([]);
  const [tick, setTick] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void tick; // Pasife al / Aktif yap sonrası yeniden yükle
      let alive = true;
      const supabase = getSupabase();
      Promise.all([getFarmer(supabase, id), listFieldsByFarmer(supabase, id).catch(() => [])])
        .then(([f, list]) => {
          if (!alive) return;
          setFarmer(f);
          setFields(list);
        })
        .catch(() => alive && setFarmer(null));
      return () => {
        alive = false;
      };
    }, [id, tick]),
  );

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (farmer === undefined) return null;

  const toggle = async (active: boolean) => {
    if (!farmer) return;
    setBusy(true);
    setError(null);
    const r = await setFarmerActive(getSupabase(), farmer.id, active);
    setBusy(false);
    setConfirm(false);
    if (!r.ok) return setError(tr.farmers.errors[r.error]);
    setToast(active ? tr.farmers.activated : tr.farmers.deactivated);
    setTick((t) => t + 1);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/farmers'))}
        label={membership.dealerName}
        title={farmer?.fullName ?? tr.farmers.notFound}
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 18 }}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        {farmer ? (
          <>
            {farmer.inactive ? <Notice kind="info">{tr.farmers.inactiveNotice}</Notice> : null}
            <View style={s.card}>
              <Row label={tr.farmers.phone} value={farmer.phone} />
              <Row label={tr.farmers.village} value={farmer.village} />
              <Row label={tr.farmers.district} value={farmer.district} />
            </View>
            <LinkCard farmerId={farmer.id} />
            <BigButton
              variant="secondary"
              title={tr.farmers.edit}
              onPress={() => router.push({ pathname: '/farmers/[id]/edit', params: { id: farmer.id } })}
            />
            <Text style={s.section}>{tr.fields.title}</Text>
            {fields.length === 0 ? <Text style={s.label}>{tr.fields.empty}</Text> : null}
            {fields.map((f) => (
              <FieldCard
                key={f.id}
                field={f}
                onPress={() => router.push({ pathname: '/fields/[id]', params: { id: f.id } })}
              />
            ))}
            <BigButton
              title={tr.fields.add}
              onPress={() => router.push({ pathname: '/fields/new', params: { farmerId: farmer.id } })}
            />
            {farmer.inactive ? (
              <BigButton title={tr.farmers.activate} onPress={() => toggle(true)} busy={busy} />
            ) : (
              <BigButton variant="cancel" title={tr.farmers.deactivate} onPress={() => setConfirm(true)} />
            )}
          </>
        ) : (
          <Notice kind="error">{tr.farmers.notFound}</Notice>
        )}
      </ScrollView>
      <ConfirmDialog
        visible={confirm}
        title={tr.farmers.deactivateTitle(farmer?.fullName ?? '')}
        text={tr.farmers.deactivateText}
        confirm={tr.farmers.deactivate}
        cancel={tr.farmers.cancel}
        busy={busy}
        onConfirm={() => toggle(false)}
        onCancel={() => setConfirm(false)}
      />
      <Toast text={toast} onHide={() => setToast(null)} />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={{ gap: 2 }}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.value}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 14,
  },
  label: { fontFamily, fontSize: 16, color: colors.textSecondary },
  value: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  section: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
});
