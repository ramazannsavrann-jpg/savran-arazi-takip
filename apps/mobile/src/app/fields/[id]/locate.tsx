import { tr } from '@savran/i18n';
import { TURKEY_CENTER } from '@savran/shared';
import { getField, setFieldLocation, type Field } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Notice } from '@/components/form';
import { MapView } from '@/components/map/MapView';
import type { MapCommand } from '@/components/map/types';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { captureLocation } from '@/lib/location';
import { getSupabase } from '@/lib/supabase';
import { LoadingScreen, MessageScreen } from '@/components/LoadingScreen';
import { useRetryWhile } from '@/lib/retry';

/**
 * Arazi → "Konumu belirle" (KARARLAR 30/40; Ramazan, 2026-12-09: "Konumu işaretle" ile "Haritada düzelt" birleşti).
 * Ekran açılınca GPS ön planda bir kez okunur, harita ve mavi iğne oraya açılır; kayıtlı konum varsa gri işaretle
 * görünür. İğne sürüklenir ya da dokunulan yere gelir; "Bu konumu kaydet". GPS alınamazsa iğne kayıtlı konumda
 * (yoksa Türkiye ortasında) açılır. Sürekli takip yok. Doğruluk yalnız iğne GPS'ten oynatılmadan kaydedilirse yazılır.
 */
export default function LocateField() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [field, setField] = useState<Field | null | undefined>(undefined);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setTry] = useState(0);
  const retry = useCallback(() => setTry((n) => n + 1), []);
  const cmd = useRef<((c: MapCommand) => void) | null>(null);
  /** Telefonun o anki konumu (undefined: alınıyor; null: alınamadı). */
  const [here, setHere] = useState<{ lat: number; lng: number; accuracy: number | null } | null | undefined>(
    undefined,
  );

  useEffect(() => {
    let alive = true;
    getField(getSupabase(), id)
      .then(async (f) => {
        if (!alive) return;
        setField(f);
        setFailed(false);
        if (!f) return;
        const r = await captureLocation();
        if (!alive) return;
        if (r.ok) {
          setHere({ lat: r.latitude, lng: r.longitude, accuracy: r.accuracy });
          setPos({ lat: r.latitude, lng: r.longitude });
        } else {
          setHere(null);
          if (f.latitude !== null && f.longitude !== null) setPos({ lat: f.latitude, lng: f.longitude });
          setMessage({ kind: 'error', text: tr.fields.locationErrors[r.error] });
        }
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [id, attempt]);
  useRetryWhile(failed && field === undefined, retry);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (field === undefined) return <LoadingScreen title={tr.map.fixTitle} failed={failed} onRetry={retry} />;
  if (!field) return <MessageScreen title={tr.map.fixTitle} text={tr.fields.notFound} />;

  const saved =
    field.latitude !== null && field.longitude !== null
      ? { lat: field.latitude, lng: field.longitude }
      : null;
  const start = here ? { lat: here.lat, lng: here.lng } : saved;
  const locating = here === undefined;
  const save = async () => {
    if (!pos) return;
    setBusy(true);
    const untouched = here && pos.lat === here.lat && pos.lng === here.lng;
    const r = await setFieldLocation(
      getSupabase(),
      field.id,
      pos.lat,
      pos.lng,
      untouched ? here.accuracy : null,
    );
    setBusy(false);
    if (!r.ok) return setMessage({ kind: 'error', text: tr.fields.errors[r.error] });
    // Altta duran arazi ekranına döner (ikinci bir kopya açılırsa Geri aynı araziyi yeniden gösteriyordu).
    router.dismissTo({ pathname: '/fields/[id]', params: { id: field.id, located: String(Date.now()) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        label={field.name}
        title={tr.map.fixTitle}
        subtitle={saved ? tr.map.fixHintSaved : tr.map.fixHint}
      />
      <View style={{ flex: 1 }}>
        {locating ? (
          <View style={{ padding: sizes.screenPadding }}>
            <Notice kind="info">{tr.fields.locating}</Notice>
          </View>
        ) : (
          <MapView
            init={{ mode: 'pick', pick: start ?? TURKEY_CENTER, zoom: start ? 17 : 6, saved }}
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
      </View>
    </View>
  );
}
