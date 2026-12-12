import { tr } from '@savran/i18n';
import {
  DEFAULT_VISIT_SETTINGS,
  mapHtml,
  VISIT_TONES,
  visitAge,
  visitTone,
  visitToneRange,
  type MapPoint,
  type VisitSettings,
  type VisitTone,
} from '@savran/shared';
import { getVisitSettings, listMapFields, type MapField } from '@savran/supabase-client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { visitAgeText } from './Farmers';
import { useLive } from './live';
import { href } from './route';
import { getSupabase } from './supabase';

type MapEvent = { type: 'ready' } | { type: 'tap'; id: string } | { type: 'error'; message: string };

const toPoints = (fields: MapField[], vs: VisitSettings): MapPoint[] =>
  fields.map((f) => ({
    id: f.fieldId,
    lat: f.lat,
    lng: f.lng,
    color: vs.colors[visitTone(visitAge(f.lastVisitAt), vs)],
    label: `${f.farmerName}, ${f.fieldName}`,
  }));

const rangeText = (tone: VisitTone, vs: VisitSettings) => {
  const r = visitToneRange(tone, vs);
  if (!r) return '';
  return r[1] === null ? tr.map.rangeUp(r[0]) : tr.map.range(r[0], r[1]);
};

/**
 * Web Harita: mobildeki aynı MapLibre + OpenFreeMap sayfası (iframe). Ziyaret durumuna göre renkli iğneler;
 * iğneye tıklayınca kart (Yol tarifi · Araziyi aç). Yeni konum / ziyaret canlı gelir. Rota telefonda.
 * Renkler ve gün sınırları bayinin ayarından (değiştirme telefonda: Diğer → Harita renkleri).
 */
export function MapPage({ dealerId }: { dealerId: string }) {
  const [data, setData] = useState<{ fields: MapField[]; withoutLocation: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const ready = useRef(false);
  const latest = useRef<MapField[]>([]);
  const [vs, setVs] = useState<VisitSettings>(DEFAULT_VISIT_SETTINGS);
  const vsRef = useRef<VisitSettings>(DEFAULT_VISIT_SETTINGS);

  const send = (cmd: unknown) => {
    const w = frame.current?.contentWindow as (Window & { __cmd?: (c: unknown) => void }) | null;
    w?.__cmd?.(cmd);
  };

  const load = useCallback(() => {
    Promise.all([
      listMapFields(getSupabase(), dealerId),
      getVisitSettings(getSupabase(), dealerId).catch(() => DEFAULT_VISIT_SETTINGS),
    ])
      .then(([d, v]) => {
        latest.current = d.fields;
        vsRef.current = v;
        setVs(v);
        setData(d);
        setFailed(false);
        if (ready.current) send({ type: 'points', points: toPoints(d.fields, v), selected: [] });
      })
      .catch(() => setFailed(true));
  }, [dealerId]);
  useEffect(load, [load]);
  useLive(
    `web-harita-${dealerId}`,
    [
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
      { table: 'dealers', filter: `id=eq.${dealerId}` },
    ],
    load,
  );

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { source?: string; data?: string };
      if (d?.source !== 'savran-map' || typeof d.data !== 'string') return;
      let ev: MapEvent;
      try {
        ev = JSON.parse(d.data) as MapEvent;
      } catch {
        return;
      }
      if (ev.type === 'ready') {
        ready.current = true;
        send({ type: 'points', points: toPoints(latest.current, vsRef.current), selected: [], fit: true });
      } else if (ev.type === 'tap') setOpenId(ev.id);
      else if (ev.type === 'error') setMapError(true);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);

  // Harita sayfası bir kez kurulur; sonraki değişiklikler komutla gider (iframe yeniden yüklenmez).
  const hasFields = !!data && data.fields.length > 0;
  const html = useMemo(
    () => (hasFields ? mapHtml({ mode: 'fields', points: [], selected: [] }) : ''),
    [hasFields],
  );
  const byId = useMemo(() => new Map((data?.fields ?? []).map((f) => [f.fieldId, f])), [data]);
  const open = openId ? byId.get(openId) : undefined;

  return (
    <section className="plans" aria-label={tr.map.title}>
      <h2>{tr.map.title}</h2>
      <div className="legend">
        {VISIT_TONES.map((tone) => (
          <span key={tone} className="legend-item">
            <span className="dot" style={{ background: vs.colors[tone] }} />
            {tr.map.tones[tone]}
            {rangeText(tone, vs) ? <span className="legend-range">{` · ${rangeText(tone, vs)}`}</span> : null}
          </span>
        ))}
      </div>
      {failed ? (
        <div className="notice error" role="alert">
          {tr.visits.errors.network}
        </div>
      ) : null}
      {mapError ? (
        <div className="notice error" role="alert">
          {tr.map.loadError}
        </div>
      ) : null}
      {data === null && !failed ? <p>{tr.map.loading}</p> : null}
      {data && data.fields.length === 0 ? <p>{tr.map.empty}</p> : null}
      {hasFields ? (
        <>
          <p className="meta">
            {tr.map.count(data.fields.length)}
            {data.withoutLocation > 0 ? `  ·  ${tr.map.withoutLocation(data.withoutLocation)}` : ''}
          </p>
          <iframe ref={frame} className="map-frame" srcDoc={html} title={tr.map.title} />
        </>
      ) : null}
      {open ? (
        <div className="card map-card">
          <strong className="row-title">{open.farmerName}</strong>
          <div>{[open.fieldName, open.crop].filter(Boolean).join(' · ')}</div>
          <div
            className="age"
            style={{
              color: ((c) => (c === '#F2B705' ? '#8A6100' : c))(
                vs.colors[visitTone(visitAge(open.lastVisitAt), vs)],
              ),
            }}
          >
            {visitAgeText(visitAge(open.lastVisitAt))}
          </div>
          <div className="row">
            <a
              className="link-button"
              href={`https://www.google.com/maps/dir/?api=1&destination=${open.lat},${open.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              {tr.map.directions}
            </a>
            <a className="link-button secondary" href={href('araziler', open.fieldId)}>
              {tr.map.openField}
            </a>
          </div>
          <button type="button" className="big secondary" onClick={() => setOpenId(null)}>
            {tr.map.close}
          </button>
        </div>
      ) : null}
    </section>
  );
}
