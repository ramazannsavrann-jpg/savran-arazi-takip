import { tr } from '@savran/i18n';
import { TURKEY_CENTER } from '@savran/shared';
import { getField, setFieldLocation, type Field } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Notice, TextLink } from '@/components/form';
import { MapView } from '@/components/map/MapView';
import type { MapCommand } from '@/components/map/types';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { captureLocation } from '@/lib/location';
import { getSupabase } from '@/lib/supabase';

/**
 * Arazi → "Haritada düzelt" (KARARLAR 30/40): iğne sürüklenir ya da haritada dokunulan yere gelir; "Bu konumu kaydet".
 * Konum kayıtlı değilse ekran açılınca (bayi "Haritada düzelt"e bastığında) GPS ön planda bir kez okunur ve harita
 * oraya açılır (Ramazan, 2026-12-08: önce Türkiye ortası açılıyordu, ayrı düğme gereksizdi). Sürekli takip yok.
 * Elle düzeltilen konumda doğruluk boş kalır.
 */
export default function LocateField() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [field, setField] = useState<Field | null | undefined>(undefined);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const cmd = useRef<((c: MapCommand) => void) | null>(null);
  /** Konumu kayıtlı olmayan arazide telefonun o anki konumu (undefined: alınıyor; null: alınamadı). */
  const [here, setHere] = useState<{ lat: number; lng: number } | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    getField(getSupabase(), id)
      .then(async (f) => {
        if (!alive) return;
        setField(f);
        if (f && f.latitude !== null && f.longitude !== null) {
          setPos({ lat: f.latitude, lng: f.longitude });
          return;
        }
        if (!f) return;
        const r = await captureLocation();
        if (!alive) return;
        if (r.ok) {
          setHere({ lat: r.latitude, lng: r.longitude });
          setPos({ lat: r.latitude, lng: r.longitude });
        } else {
          setHere(null);
          setMessage({ kind: 'error', text: tr.fields.locationErrors[r.error] });
        }
      })
      .catch(() => alive && setField(null));
    return () => {
      alive = false;
    };
  }, [id]);

  if (session === undefined || membership === undefined || field === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (!field) return <Notice kind="error">{tr.fields.notFound}</Notice>;

  const start =
    field.latitude !== null && field.longitude !== null
      ? { lat: field.latitude, lng: field.longitude }
      : (here ?? null);
  const locating = start === null && here === undefined;
  const save = async () => {
    if (!pos) return;
    setBusy(true);
    const r = await setFieldLocation(getSupabase(), field.id, pos.lat, pos.lng, null);
    setBusy(false);
    if (!r.ok) return setMessage({ kind: 'error', text: tr.fields.errors[r.error] });
    router.replace({ pathname: '/fields/[id]', params: { id: field.id, located: '1' } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={field.name} title={tr.map.fixTitle} subtitle={tr.map.fixHint} />
      <View style={{ flex: 1 }}>
        {locating ? (
          <View style={{ padding: sizes.screenPadding }}>
            <Notice kind="info">{tr.fields.locating}</Notice>
          </View>
        ) : (
          <MapView
            init={{ mode: 'pick', pick: start ?? TURKEY_CENTER, zoom: start ? 17 : 6 }}
            onEvent={(e) => {
              if (e.type === 'pick') setPos({ lat: e.lat, lng: e.lng });
              if (e.type === 'error') setMessage({ kind: 'error', text: tr.map.loadError });
            }}
            commandRef={cmd}
            label={tr.map.fixTitle}
          />
        )}
      </View>
      <View style={{ padding: sizes.screenPadding, gap: 10, backgroundColor: colors.card }}>
        {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
        <BigButton title={tr.map.fixSave} onPress={save} busy={busy} disabled={!pos} />
        <TextLink
          title={tr.common.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
    </View>
  );
}
