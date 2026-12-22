import { tr } from '@savran/i18n';
import {
  managesDealer,
  DEFAULT_VISIT_SETTINGS,
  MAX_ROUTE_STOPS,
  orderStops,
  routeUrl,
  VISIT_TONES,
  visitAge,
  visitPin,
  visitTone,
  visitToneRange,
  type MapPoint,
  type VisitSettings,
  type VisitTone,
} from '@savran/shared';
import { getVisitSettings, listMapFields, type MapField } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { CropBox } from '@/components/CropImage';
import { Notice } from '@/components/form';
import { Icon } from '@/components/Icon';
import { MapView } from '@/components/map/MapView';
import type { MapCommand, MapEvent } from '@/components/map/types';
import { BigButton, TopBand } from '@/components/ui';
import { visitAgeText } from '@/components/VisitRow';
import { useMyDealer } from '@/lib/auth';
import { openDirections } from '@/lib/directions';
import { useLiveTables } from '@/lib/live';
import { captureLocation } from '@/lib/location';
import { getSupabase } from '@/lib/supabase';
import { tabBack } from '@/lib/tab-back';
import { useRetryWhile } from '@/lib/retry';

/**
 * Bayi → Harita (KAPSAM §10): konumu kayıtlı araziler, ziyaret durumuna göre renkli iğneler.
 * İğneye dokununca altta arazi kartı (Araziyi aç · Yol tarifi · Rotaya ekle). Seçilen araziler en yakından
 * başlayarak sıralanıp Google Haritalar'da çok duraklı rota olarak açılır. Yeni plan/konum canlı gelir.
 */
export default function MapScreen() {
  const { membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [data, setData] = useState<{ fields: MapField[]; withoutLocation: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [route, setRoute] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const cmd = useRef<((c: MapCommand) => void) | null>(null);
  const ready = useRef(false);
  const [vs, setVs] = useState<VisitSettings>(DEFAULT_VISIT_SETTINGS);
  // Sarı nokta açık zeminde okunmaz: kartta yazı rengi olarak koyu sarı kullanılır.
  const toneText = (tone: VisitTone) => (vs.colors[tone] === '#F2B705' ? '#8A6100' : vs.colors[tone]);

  const toPoints = useCallback(
    (fields: MapField[]): MapPoint[] =>
      fields.map((f) => ({
        id: f.fieldId,
        lat: f.lat,
        lng: f.lng,
        ...visitPin(f.lastVisitAt, vs, tr.map.neverShort),
        label: `${f.farmerName}, ${f.fieldName}, ${visitAgeText(visitAge(f.lastVisitAt))}`,
      })),
    [vs],
  );

  const load = useCallback(() => {
    if (!dealerId) return;
    getVisitSettings(getSupabase(), dealerId)
      .then(setVs)
      .catch(() => undefined);
    listMapFields(getSupabase(), dealerId)
      .then((d) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
    // Yalnız bayiye bağlı: renk ayarı ya da rota da buraya yazılırsa her cevap yeni bir yükleme başlatır ve
    // ekran durmadan kendini yeniler (2026-12-16'da sunucu kayıtlarında bulundu: 12 dakikada 900 yenileme).
  }, [dealerId]);
  useFocusEffect(load);
  useRetryWhile(failed, load);
  // Veri, renk ayarı veya rota değişince iğneler yeniden çizilir (sunucuya istek gitmez).
  useEffect(() => {
    if (data && ready.current)
      cmd.current?.({ type: 'points', points: toPoints(data.fields), selected: route });
  }, [data, toPoints, route]);
  const tables = useMemo(
    () => [
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
      { table: 'dealers', filter: `id=eq.${dealerId}` },
    ],
    [dealerId],
  );
  useLiveTables(dealerId ? `harita-${dealerId}` : undefined, tables, load);

  const byId = useMemo(() => new Map((data?.fields ?? []).map((f) => [f.fieldId, f])), [data]);
  const open = openId ? byId.get(openId) : undefined;

  const onEvent = useCallback(
    (e: MapEvent) => {
      if (e.type === 'ready') {
        ready.current = true;
        if (data)
          cmd.current?.({ type: 'points', points: toPoints(data.fields), selected: route, fit: true });
      } else if (e.type === 'tap') {
        setOpenId(e.id);
        const f = byId.get(e.id);
        // Kart açılınca harita küçülür: seçilen iğne görünür kalsın diye ortalanır.
        if (f) setTimeout(() => cmd.current?.({ type: 'focus', lat: f.lat, lng: f.lng }), 50);
      } else if (e.type === 'error') setMapError(true);
    },
    [data, toPoints, route, byId],
  );

  const toggleRoute = (id: string) => {
    setNotice(null);
    if (route.includes(id)) return setRoute(route.filter((x) => x !== id));
    if (route.length >= MAX_ROUTE_STOPS) return setNotice(tr.map.routeFull(MAX_ROUTE_STOPS));
    setRoute([...route, id]);
  };
  const openRoute = async () => {
    const stops = route.map((id) => byId.get(id)).filter((f): f is MapField => !!f);
    if (stops.length === 0) return;
    const here = await captureLocation();
    const ordered = orderStops(stops, here.ok ? { lat: here.latitude, lng: here.longitude } : null);
    await Linking.openURL(routeUrl(ordered));
  };

  const rangeText = (tone: VisitTone) => {
    const r = visitToneRange(tone, vs);
    if (!r) return '';
    return r[1] === null ? tr.map.rangeUp(r[0]) : tr.map.range(r[0], r[1]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => tabBack('/dealer/map')}
        label={membership?.dealerName ?? tr.appName}
        title={tr.map.title}
      />
      {/* Arazi kartı açıkken renk açıklaması gizlenir; küçük telefonda haritaya yer kalsın. */}
      {open ? null : (
        <View style={s.legend} accessibilityRole="summary">
          {VISIT_TONES.map((tone) => (
            <View key={tone} style={s.legendItem}>
              <View style={[s.dot, { backgroundColor: vs.colors[tone] }]} />
              <Text style={s.legendText}>
                {tr.map.tones[tone]}
                {rangeText(tone) ? <Text style={s.legendRange}>{` · ${rangeText(tone)}`}</Text> : null}
              </Text>
            </View>
          ))}
          {managesDealer(membership?.role) ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push('/map-colors')}
              style={s.legendEdit}
            >
              <Text style={s.legendEditText}>{tr.map.colors.edit}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      {failed ? <Notice kind="error">{tr.visits.errors.network}</Notice> : null}
      {mapError ? <Notice kind="error">{tr.map.loadError}</Notice> : null}
      {data && data.fields.length === 0 ? (
        <View style={{ padding: sizes.screenPadding, gap: 8 }}>
          <Text style={s.body}>{tr.map.empty}</Text>
        </View>
      ) : null}
      {data && data.fields.length > 0 ? (
        <>
          <View style={{ flex: 1, minHeight: 140 }}>
            <MapView
              init={{ mode: 'fields', points: toPoints(data.fields), selected: route }}
              onEvent={onEvent}
              commandRef={cmd}
              label={tr.map.title}
            />
          </View>
          <View style={s.panel}>
            {notice ? <Notice kind="error">{notice}</Notice> : null}
            {open ? (
              <View style={{ gap: 10 }}>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push({ pathname: '/farmers/[id]', params: { id: open.farmerId } })}
                  style={({ pressed }) => [s.person, pressed && { backgroundColor: colors.blueSoft }]}
                >
                  <CropBox crop={open.crop} size={40} style={{ width: 52, height: 52, borderRadius: 14 }} />
                  <Text style={[s.title, { flex: 1, color: colors.blue }]}>{open.farmerName}</Text>
                  <Icon name="chevron" size={24} color={colors.blue} />
                </Pressable>
                <Text style={s.body}>{[open.fieldName, open.crop].filter(Boolean).join(' · ')}</Text>
                <Text
                  style={[
                    s.body,
                    { fontWeight: '800', color: toneText(visitTone(visitAge(open.lastVisitAt), vs)) },
                  ]}
                >
                  {visitAgeText(visitAge(open.lastVisitAt))}
                </Text>
                <BigButton
                  title={tr.map.directions}
                  onPress={() => void openDirections(open.lat, open.lng)}
                />
                <View style={s.row}>
                  <BigButton
                    variant="secondary"
                    title={route.includes(open.fieldId) ? tr.map.removeFromRoute : tr.map.addToRoute}
                    onPress={() => toggleRoute(open.fieldId)}
                    style={{ flex: 1 }}
                  />
                  <BigButton
                    variant="secondary"
                    title={tr.map.openField}
                    onPress={() => router.push({ pathname: '/fields/[id]', params: { id: open.fieldId } })}
                    style={{ flex: 1 }}
                  />
                </View>
                <BigButton variant="secondary" title={tr.map.close} onPress={() => setOpenId(null)} />
              </View>
            ) : route.length > 0 ? (
              <View style={{ gap: 10 }}>
                <Text style={s.title}>{tr.map.routeTitle(route.length)}</Text>
                <Text style={s.meta}>{tr.map.routeHint}</Text>
                <BigButton title={tr.map.routeOpen} onPress={() => void openRoute()} />
                <BigButton variant="secondary" title={tr.map.routeClear} onPress={() => setRoute([])} />
              </View>
            ) : (
              <Text style={s.meta}>
                {tr.map.count(data.fields.length)}
                {data.withoutLocation > 0 ? `  ·  ${tr.map.withoutLocation(data.withoutLocation)}` : ''}
              </Text>
            )}
          </View>
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    paddingHorizontal: sizes.screenPadding,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: '#C9D6E2',
  },
  legendItem: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.white },
  legendText: { flexShrink: 1, fontFamily, fontSize: 16, fontWeight: '700', color: colors.text },
  legendRange: { fontFamily, fontSize: 15, fontWeight: '400', color: colors.textSecondary },
  legendEdit: { minHeight: sizes.minTouch, justifyContent: 'center' },
  legendEditText: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.blue },
  panel: {
    padding: sizes.screenPadding,
    backgroundColor: colors.card,
    borderTopWidth: sizes.cardBorder,
    borderTopColor: colors.navy,
    gap: 8,
  },
  row: { flexDirection: 'row', gap: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 14 },
  title: { fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  body: { fontFamily, fontSize: 18, color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
