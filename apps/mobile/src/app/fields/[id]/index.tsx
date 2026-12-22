import { tr } from '@savran/i18n';
import {
  formatNumberTr,
  formatTrDate,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  isVisitStale,
  visitAge,
} from '@savran/shared';
import {
  getFarmer,
  getField,
  listPlans,
  listSeasons,
  listVisitsForField,
  type Field,
  type PlanListItem,
  type Season,
  type Visit,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Notice } from '@/components/form';
import { PlanRow } from '@/components/PlanRow';
import { BigButton, TopBand } from '@/components/ui';
import { visitAgeText } from '@/components/VisitRow';
import { useMyDealer } from '@/lib/auth';
import { openDirections } from '@/lib/directions';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';

/**
 * Arazi detayı: Gübreleme planı yaz, son ziyaret, tek bilgi kartı (+ "Araziyi düzenle"), Yol tarifi, tek
 * "Konumu belirle" (harita telefonun konumunda açılır; Ramazan, 2026-12-09), planlar, ziyaret geçmişi, Sezonlar.
 * Şimdilik ziyaret = yeni plan yazılması (KARARLAR 37); canlı güncellenir.
 */
export default function FieldDetail() {
  const { id, located } = useLocalSearchParams<{ id: string; located?: string }>();
  const { session, membership } = useMyDealer();
  const [field, setField] = useState<Field | null | undefined>(undefined);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [plans, setPlans] = useState<PlanListItem[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [farmerInactive, setFarmerInactive] = useState(false);
  const message = located ? tr.map.fixSaved : null;

  const load = useCallback(() => {
    let alive = true;
    const supabase = getSupabase();
    Promise.all([
      getField(supabase, id),
      listSeasons(supabase, id).catch(() => []),
      listPlans(supabase, { dealerId: membership?.dealerId, fieldId: id }).catch(() => []),
      listVisitsForField(supabase, id).catch(() => []),
    ])
      .then(([f, s, p, v]) => {
        if (!alive) return;
        // Pasif çiftçinin arazisinde "Gübreleme planı yaz" yerine bilgi (ISTEKLER 31).
        if (f)
          getFarmer(supabase, f.farmerId)
            .then((fm) => alive && setFarmerInactive(!!fm?.inactive))
            .catch(() => undefined);
        setField(f);
        setSeasons(s);
        setPlans(p);
        setVisits(v);
      })
      .catch(() => alive && setField(null));
    return () => {
      alive = false;
    };
  }, [id, membership?.dealerId]);
  useFocusEffect(load);
  const reload = useCallback(() => {
    load();
  }, [load]);
  const tables = useMemo(
    () => [
      { table: 'visits', filter: `field_id=eq.${id}` },
      { table: 'fertilization_plans', filter: `field_id=eq.${id}` },
    ],
    [id],
  );
  useLiveTables(id ? `arazi-${id}` : undefined, tables, reload);

  if (session === undefined || membership === undefined || field === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (!field) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, padding: sizes.screenPadding }}>
        <Notice kind="error">{tr.fields.notFound}</Notice>
      </View>
    );
  }

  const hasLocation = field.latitude !== null && field.longitude !== null;
  const age = visitAge(visits[0]?.visitedAt);

  const meta = [
    field.crop,
    field.variety,
    field.areaDecare ? tr.fields.areaShort(formatNumberTr(field.areaDecare)) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() =>
          router.canGoBack()
            ? router.back()
            : router.replace({ pathname: '/farmers/[id]', params: { id: field.farmerId } })
        }
        label={membership.dealerName}
        title={field.name}
        subtitle={meta || undefined}
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}>
        {message ? <Notice kind="info">{message}</Notice> : null}

        {farmerInactive ? (
          <Notice kind="info">{tr.farmers.inactiveNotice}</Notice>
        ) : (
          <BigButton
            title={tr.plan.write}
            hint={tr.plan.writeHint}
            onPress={() => router.push({ pathname: '/plans/new', params: { fieldId: field.id } })}
          />
        )}

        <View style={s.card}>
          <Text style={s.heading}>{tr.visits.lastVisit}</Text>
          <Text style={[s.age, isVisitStale(age) && { color: '#B42318' }]}>{visitAgeText(age)}</Text>
          {visits[0] ? (
            <Text style={s.meta}>{tr.visits.by(visits[0].visitorName ?? tr.plan.deletedUser)}</Text>
          ) : null}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>{tr.fields.info}</Text>
          <InfoLine label={tr.fields.crop} value={field.crop} />
          <InfoLine label={tr.fields.variety} value={field.variety} />
          <InfoLine
            label={tr.fields.area}
            value={field.areaDecare ? formatNumberTr(field.areaDecare) : null}
          />
          <InfoLine
            label={tr.fields.plantedOn}
            value={field.plantedOn ? formatTrDate(field.plantedOn) : null}
          />
          <InfoLine label={tr.fields.location} value={hasLocation ? tr.fields.locationSet : null} />
          {!hasLocation ? <Text style={s.meta}>{tr.fields.noLocation}</Text> : null}
          {field.notes ? <Text style={s.meta}>{field.notes}</Text> : null}
          {/* Konum düğmesi ikincil ve bu kutunun içinde: iki eşit mavi düğme kararsız bırakıyordu (KARARLAR 74). */}
          <BigButton
            variant="secondary"
            title={tr.fields.setLocation}
            hint={tr.fields.setLocationHint}
            onPress={() => router.push({ pathname: '/fields/[id]/locate', params: { id: field.id } })}
          />
          <BigButton
            variant="secondary"
            title={tr.fields.editTitle}
            onPress={() => router.push({ pathname: '/fields/[id]/edit', params: { id: field.id } })}
          />
        </View>
        {hasLocation ? (
          <BigButton
            variant="secondary"
            title={tr.fields.directions}
            onPress={() => openDirections(field.latitude!, field.longitude!)}
          />
        ) : null}

        <Text style={s.section}>{tr.plan.fieldPlans}</Text>
        {plans.length === 0 ? <Text style={s.meta}>{tr.plan.fieldPlansEmpty}</Text> : null}
        {plans.map((p) => (
          <PlanRow
            key={p.planId}
            plan={p}
            mode="dealer"
            showDate
            onPress={() => router.push({ pathname: '/plans/[id]', params: { id: p.planId } })}
          />
        ))}

        <Text style={s.section}>{tr.visits.history}</Text>
        {visits.length === 0 ? <Text style={s.meta}>{tr.visits.historyEmpty}</Text> : null}
        {visits.length > 0 ? (
          <View style={s.card}>
            {visits.map((v) => (
              <View key={v.id} style={{ gap: 2, paddingVertical: 4 }}>
                <Text style={s.heading}>
                  {tr.visits.historyLine(
                    formatTrDateOfTimestamp(v.visitedAt),
                    formatTrTimeOfTimestamp(v.visitedAt),
                  )}
                </Text>
                <Text style={s.meta}>{tr.visits.by(v.visitorName ?? tr.plan.deletedUser)}</Text>
                {v.note ? <Text style={s.meta}>{v.note}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}

        <Text style={s.section}>{tr.fields.seasons}</Text>
        {seasons.length === 0 ? <Text style={s.meta}>{tr.fields.seasonsEmpty}</Text> : null}
        {seasons.map((se) => (
          <View key={se.id} style={s.card}>
            <Text style={s.heading}>{se.name}</Text>
            <Text style={s.meta}>
              {[se.crop, se.variety, se.startedOn ? formatTrDate(se.startedOn) : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        ))}
        <BigButton
          variant="secondary"
          title={tr.fields.seasonAdd}
          onPress={() => router.push({ pathname: '/fields/[id]/season', params: { id: field.id } })}
        />
      </ScrollView>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <Text style={s.meta}>
      {label}: <Text style={s.value}>{value}</Text>
    </Text>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 6,
  },
  heading: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  section: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
  meta: { fontFamily, fontSize: 17, color: colors.textSecondary, lineHeight: 24 },
  value: { fontFamily, fontWeight: '700', color: colors.text },
  age: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
});
