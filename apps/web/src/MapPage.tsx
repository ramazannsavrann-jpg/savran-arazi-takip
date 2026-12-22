import { tr } from '@savran/i18n';
import {
  DEFAULT_VISIT_SETTINGS,
  mapHtml,
  validVisitDays,
  VISIT_PALETTE,
  VISIT_TONES,
  visitAge,
  visitPin,
  visitTone,
  visitToneRange,
  type MapPoint,
  type VisitSettings,
  type VisitTone,
} from '@savran/shared';
import { getVisitSettings, listMapFields, updateVisitSettings, type MapField } from '@savran/supabase-client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { visitAgeText } from './Farmers';
import { CropBox, RowArrow } from './CropImage';
import { useLive } from './live';
import { href } from './route';
import { getSupabase } from './supabase';

type MapEvent = { type: 'ready' } | { type: 'tap'; id: string } | { type: 'error'; message: string };

const toPoints = (fields: MapField[], vs: VisitSettings): MapPoint[] =>
  fields.map((f) => ({
    id: f.fieldId,
    lat: f.lat,
    lng: f.lng,
    ...visitPin(f.lastVisitAt, vs, tr.map.neverShort),
    label: `${f.farmerName}, ${f.fieldName}, ${visitAgeText(visitAge(f.lastVisitAt))}`,
  }));

const rangeText = (tone: VisitTone, vs: VisitSettings) => {
  const r = visitToneRange(tone, vs);
  if (!r) return '';
  return r[1] === null ? tr.map.rangeUp(r[0]) : tr.map.range(r[0], r[1]);
};

/**
 * Web Harita: mobildeki aynı MapLibre + OpenFreeMap sayfası (iframe). Ziyaret durumuna göre renkli iğneler;
 * iğneye tıklayınca kart (Yol tarifi · Araziyi aç). Yeni konum / ziyaret canlı gelir. Rota telefonda.
 * Renkler ve gün sınırları bayinin ayarından; sahip "Renkleri ayarla" ile buradan da değiştirir (telefonda: Diğer →
 * Harita renkleri).
 */
export function MapPage({ dealerId, owner = false }: { dealerId: string; owner?: boolean }) {
  const [editing, setEditing] = useState(false);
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
        {owner && !editing ? (
          <button type="button" className="text-button" onClick={() => setEditing(true)}>
            {tr.map.colors.edit}
          </button>
        ) : null}
      </div>
      {owner && editing ? (
        <MapColorsForm
          dealerId={dealerId}
          initial={vs}
          onDone={() => {
            setEditing(false);
            load();
          }}
        />
      ) : null}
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
          <a className="map-person" href={href('ciftciler', open.farmerId)}>
            <CropBox crop={open.crop} size={40} className="tile" />
            <strong className="row-title">{open.farmerName}</strong>
            <RowArrow />
          </a>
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

/** Web: harita renkleri ayarı (yalnız sahip; sunucu da denetler). Telefondaki ekranla aynı kurallar. */
function MapColorsForm({
  dealerId,
  initial,
  onDone,
}: {
  dealerId: string;
  initial: VisitSettings;
  onDone: () => void;
}) {
  const t = tr.map.colors;
  const [recent, setRecent] = useState(String(initial.recentDays));
  const [warn, setWarn] = useState(String(initial.warnDays));
  const [colors, setColors] = useState(initial.colors);
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const r = Number.parseInt(recent, 10);
  const w = Number.parseInt(warn, 10);
  const ok = validVisitDays(r, w);
  const shown: VisitSettings = {
    recentDays: ok ? r : initial.recentDays,
    warnDays: ok ? w : initial.warnDays,
    colors,
  };

  const save = async () => {
    setMsg(null);
    if (!ok) return setMsg({ kind: 'error', text: t.invalidDays });
    if (new Set(Object.values(colors)).size < VISIT_TONES.length)
      return setMsg({ kind: 'error', text: t.sameColor });
    setBusy(true);
    const res = await updateVisitSettings(getSupabase(), dealerId, shown);
    setBusy(false);
    if (res.ok) onDone();
    else setMsg({ kind: 'error', text: t.ownerOnly });
  };

  return (
    <div className="card map-colors">
      <strong className="row-title">{t.title}</strong>
      {msg ? <div className={`notice ${msg.kind}`}>{msg.text}</div> : null}
      {VISIT_TONES.map((tone) => (
        <div key={tone} className="map-colors-row">
          <span className="legend-item">
            <span className="dot" style={{ background: colors[tone] }} />
            <strong>{tr.map.tones[tone]}</strong>
          </span>
          {tone === 'recent' || tone === 'warn' ? (
            <label className="map-colors-days">
              {tone === 'recent' ? '0 –' : `${shown.recentDays + 1} –`}
              <input
                inputMode="numeric"
                aria-label={tone === 'recent' ? t.recentDays : t.warnDays}
                value={tone === 'recent' ? recent : warn}
                onChange={(e) =>
                  (tone === 'recent' ? setRecent : setWarn)(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))
                }
              />
              {tr.map.colors.days}
            </label>
          ) : tone === 'long' ? (
            <span className="meta">{tr.map.rangeUp(shown.warnDays + 1)}</span>
          ) : null}
          <div className="map-colors-palette" role="radiogroup" aria-label={t.pickColor(tr.map.tones[tone])}>
            {VISIT_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={colors[tone] === c}
                aria-label={t.colorNames[c] ?? c}
                className={colors[tone] === c ? 'swatch on' : 'swatch'}
                style={{ background: c }}
                onClick={() => setColors({ ...colors, [tone]: c })}
              />
            ))}
          </div>
        </div>
      ))}
      <p className="meta">{t.hint}</p>
      <div className="row">
        <button type="button" className="big primary" disabled={busy} onClick={() => void save()}>
          {busy ? tr.common.loading : t.save}
        </button>
        <button
          type="button"
          className="big secondary"
          onClick={() => {
            setRecent(String(DEFAULT_VISIT_SETTINGS.recentDays));
            setWarn(String(DEFAULT_VISIT_SETTINGS.warnDays));
            setColors(DEFAULT_VISIT_SETTINGS.colors);
          }}
        >
          {t.reset}
        </button>
        <button type="button" className="big secondary cancel" onClick={onDone}>
          {tr.common.cancel}
        </button>
      </div>
    </div>
  );
}
