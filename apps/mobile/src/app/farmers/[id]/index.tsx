import { tr } from '@savran/i18n';
import { getFarmer, listFieldsByFarmer, type Farmer, type Field } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FieldCard } from '@/components/FieldCard';
import { LinkCard } from '@/components/LinkCard';
import { Notice, TextLink } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/** Çiftçi detayı: bilgiler, Uygulamaya bağla (kod / QR), Düzenle, araziler. */
export default function FarmerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [farmer, setFarmer] = useState<Farmer | null | undefined>(undefined);
  const [fields, setFields] = useState<Field[]>([]);

  useFocusEffect(
    useCallback(() => {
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
    }, [id]),
  );

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (farmer === undefined) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership.dealerName} title={farmer?.fullName ?? tr.farmers.notFound} />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 18 }}>
        {farmer ? (
          <>
            <View style={s.card}>
              <Row label={tr.farmers.phone} value={farmer.phone} />
              <Row label={tr.farmers.village} value={farmer.village} />
              <Row label={tr.farmers.district} value={farmer.district} />
            </View>
            <LinkCard farmerId={farmer.id} />
            <BigButton
              variant="secondary"
              title={tr.message.send}
              hint={tr.message.sendHint}
              onPress={() => router.push({ pathname: '/farmers/[id]/message', params: { id: farmer.id } })}
            />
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
          </>
        ) : (
          <Notice kind="error">{tr.farmers.notFound}</Notice>
        )}
        <TextLink title={tr.common.back} onPress={() => router.replace('/dealer/farmers')} />
      </ScrollView>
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
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 14,
  },
  label: { fontFamily, fontSize: 16, color: colors.textSecondary },
  value: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  section: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
});
