import { tr } from '@savran/i18n';
import { mapHtml, VISIT_COLORS, visitAge, visitTone, type MapPoint, type VisitTone } from '@savran/shared';
import { listMapFields, type MapField } from '@savran/supabase-client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { visitAgeText } from './Farmers';
import { useLive } from './live';
import { href } from './route';
import { getSupabase } from './supabase';

type MapEvent = { type: 'ready' } | { type: 'tap'; id: string } | { type: 'error'; message: string };

const toPoints = (fields: MapField[]): MapPoint[] =>
  fields.map((f) => ({
    id: f.fieldId,
    lat: f.lat,
    lng: f.lng,
    color: VISIT_COLORS[visitTone(visitAge(f.lastVisitAt))],
    label: `${f.farmerName}, ${f.fieldName}`,
  }));

/**
 * Web Harita: mobildeki aynı MapLibre + OpenFreeMap sayfası (iframe). Ziyaret durumuna göre renkli iğneler;
 * iğneye tıklayınca kart (Yol tarifi · Araziyi aç). Yeni konum / ziyaret canlı gelir. Rota telefonda.
 */
export function MapPage({ dealerId }: { dealerId: string }) {
  const [data, setData] = useState<{ fields: MapField[]; withoutLocation: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const ready = useRef(false);
  const latest = useRef<MapField[]>([]);

  const send = (cmd: unknown) => {
    const w = frame.current?.contentWindow as (Window & { __cmd?: (c: unknown) => void }) | null;
    w?.__cmd?.(cmd);
  };

  const load = useCallback(() => {
    listMapFields(getSupabase(), dealerId)
      .then((d) => {
        latest.current = d.fields;
        setData(d);
        setFailed(false);
        if (ready.current) send({ type: 'points', points: toPoints(d.fields), selected: [] });
      })
      .catch(() => setFailed(true));
  }, [dealerId]);
  useEffect(load, [load]);
  useLive(
    `web-harita-${dealerId}`,
    [
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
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
        send({ type: 'points', points: toPoints(latest.current), selected: [], fit: true });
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

  const legend: [VisitTone, string][] = [
    ['recent', tr.map.legendRecent],
    ['stale', tr.map.legendStale],
    ['never', tr.map.legendNever],
  ];

  return (
    <section className="plans" aria-label={tr.map.title}>
      <h2>{tr.map.title}</h2>
      <div className="legend">
        {legend.map(([tone, text]) => (
          <span key={tone} className="legend-item">
            <span className="dot" style={{ background: VISIT_COLORS[tone] }} />
            {text}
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
          <div className="age" style={{ color: VISIT_COLORS[visitTone(visitAge(open.lastVisitAt))] }}>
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
