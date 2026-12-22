import { tr } from '@savran/i18n';
import {
  DEFAULT_VISIT_SETTINGS,
  formatAreaNumber,
  formatTrDate,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  isVisitStale,
  matchesVisitFilter,
  VISIT_TONE_FILTERS,
  visitAge,
  visitTone,
  visitToneTextColor,
  type VisitAge,
  type VisitSettings,
  type VisitToneFilter,
} from '@savran/shared';
import {
  FARMER_LIST_LIMIT,
  getFarmer,
  getFarmerLink,
  getField,
  getVisitSettings,
  listFarmers,
  setFarmerActive,
  listFieldVisits,
  listPlans,
  listSeasons,
  listVisitsForField,
  type Farmer,
  type Field,
  type FieldVisitSummary,
  type PlanListItem,
  type Season,
  type Visit,
} from '@savran/supabase-client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WebLinkCard } from './LinkCode';
import { useDebounced, useLive } from './live';
import { PlanRow } from './Plans';
import { href } from './route';
import { getSupabase } from './supabase';

export function visitAgeText(age: VisitAge): string {
  if (age.kind === 'never') return tr.visits.never;
  if (age.kind === 'today') return tr.visits.today;
  if (age.kind === 'yesterday') return tr.visits.yesterday;
  return tr.visits.daysAgo(age.days);
}

/** Ziyaret özeti satırı (Ziyaret sekmesi ve çiftçi detayındaki araziler); renk haritayla aynı. */
export function VisitRow({
  item,
  showFarmer = true,
  settings = DEFAULT_VISIT_SETTINGS,
}: {
  item: FieldVisitSummary;
  showFarmer?: boolean;
  settings?: VisitSettings;
}) {
  const age = visitAge(item.lastVisitAt);
  const tone = visitTone(age, settings);
  const place = [
    item.fieldName,
    item.crop,
    item.areaDecare ? tr.fields.areaShort(formatAreaNumber(item.areaDecare)) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <a className="card plan-row" href={href('araziler', item.fieldId)}>
      {showFarmer ? <strong className="row-title">{item.farmerName}</strong> : null}
      <span className={showFarmer ? '' : 'row-title'}>{place}</span>
      <span
        className="age"
        style={tone === 'recent' ? undefined : { color: visitToneTextColor(tone, settings) }}
      >
        {visitAgeText(age)}
      </span>
      {item.lastVisitorName ? <span className="meta">{tr.visits.lastBy(item.lastVisitorName)}</span> : null}
    </a>
  );
}

function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);
  const load = useCallback(() => {
    const mine = ++seq.current;
    fn()
      .then((d) => {
        if (mine !== seq.current) return;
        setData(d);
        setFailed(false);
      })
      .catch(() => mine === seq.current && setFailed(true));
  }, [fn]);
  useEffect(load, [load]);
  return { data, failed, load };
}

function NetworkError({ show }: { show: boolean }) {
  return show ? (
    <div className="notice error" role="alert">
      {tr.visits.errors.network}
    </div>
  ) : null;
}

function Back() {
  return (
    <button type="button" className="link left" onClick={() => window.history.back()}>
      {tr.common.back}
    </button>
  );
}

/** Çiftçiler: arama (ad Türkçe karaktersiz / telefon) + liste. Telefonda eklenen çiftçi canlı gelir. */
export function FarmerList({ dealerId }: { dealerId: string }) {
  const [query, setQuery] = useState('');
  // Pasif çiftçiler ayrı listede (ISTEKLER 31); detaydan "Aktif yap" ile geri alınır.
  const [inactive, setInactive] = useState(false);
  const q = useDebounced(query.trim());
  const fn = useCallback(
    () => listFarmers(getSupabase(), dealerId, q, { inactive }),
    [dealerId, q, inactive],
  );
  const { data, failed, load } = useLoad(fn);
  useLive(`web-ciftciler-${dealerId}`, [{ table: 'farmers', filter: `dealer_id=eq.${dealerId}` }], load);

  return (
    <section className="plans" aria-label={tr.farmers.title}>
      <h2>{inactive ? tr.farmers.inactiveTitle : tr.farmers.title}</h2>
      <div className="chips" role="group">
        <button
          type="button"
          className={!inactive ? 'chip on' : 'chip'}
          aria-pressed={!inactive}
          onClick={() => setInactive(false)}
        >
          {tr.farmers.title}
        </button>
        <button
          type="button"
          className={inactive ? 'chip on' : 'chip'}
          aria-pressed={inactive}
          onClick={() => setInactive(true)}
        >
          {tr.farmers.inactiveTitle}
        </button>
      </div>
      {inactive ? <p className="meta">{tr.farmers.inactiveHint}</p> : null}
      <label className="field">
        {tr.farmers.search}
        <input
          type="search"
          value={query}
          placeholder={tr.farmers.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <NetworkError show={failed} />
      {data === undefined && !failed ? <p>{tr.common.loading}</p> : null}
      {data ? (
        <p className="count" aria-live="polite">
          {tr.farmers.count(data.length)}
        </p>
      ) : null}
      {data?.length === 0 ? (
        <p>{q ? tr.farmers.noResult(q) : inactive ? tr.farmers.inactiveEmpty : tr.farmers.empty}</p>
      ) : null}
      {data?.map((f) => (
        <a key={f.id} className="card plan-row" href={href('ciftciler', f.id)}>
          <strong className="row-title">{f.fullName}</strong>
          <span>{f.phone}</span>
          {f.village || f.district ? (
            <span className="meta">{[f.village, f.district].filter(Boolean).join(' · ')}</span>
          ) : null}
        </a>
      ))}
      {data && data.length >= FARMER_LIST_LIMIT ? <p className="meta">{tr.farmers.tooMany}</p> : null}
    </section>
  );
}

/** Çiftçi detayı: bilgiler, uygulamaya bağlı mı, araziler (son ziyaretle), gübreleme planlamaları. */
export function FarmerDetail({ dealerId, farmerId }: { dealerId: string; farmerId: string }) {
  const fn = useCallback(async () => {
    const supabase = getSupabase();
    const farmer = await getFarmer(supabase, farmerId);
    if (!farmer) return null;
    const [link, fields, plans] = await Promise.all([
      getFarmerLink(supabase, farmerId).catch(() => null),
      listFieldVisits(supabase, { dealerId, farmerId }),
      listPlans(supabase, { dealerId, query: farmer.fullName }),
    ]);
    return { farmer, link, fields, plans: plans.filter((p) => p.farmerId === farmerId) };
  }, [dealerId, farmerId]);
  const { data, failed, load } = useLoad<{
    farmer: Farmer;
    link: { linkedAt: string } | null;
    fields: FieldVisitSummary[];
    plans: PlanListItem[];
  } | null>(fn);
  useLive(
    `web-ciftci-${farmerId}`,
    [
      { table: 'farmers', filter: `id=eq.${farmerId}` },
      { table: 'fields', filter: `farmer_id=eq.${farmerId}` },
      { table: 'farmer_links', filter: `farmer_id=eq.${farmerId}` },
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
      { table: 'fertilization_plans', filter: `farmer_id=eq.${farmerId}` },
      { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
    ],
    load,
  );

  if (data === undefined)
    return (
      <>
        <Back />
        <NetworkError show={failed} />
        {!failed ? <p>{tr.common.loading}</p> : null}
      </>
    );
  if (data === null)
    return (
      <>
        <Back />
        <div className="notice error">{tr.farmers.notFound}</div>
      </>
    );
  const { farmer, link, fields, plans } = data;
  return (
    <section className="plans" aria-label={farmer.fullName}>
      <Back />
      <h2>{farmer.fullName}</h2>
      {farmer.inactive ? <div className="notice info">{tr.farmers.inactiveNotice}</div> : null}
      <div className="card">
        <div>{farmer.phone}</div>
        {farmer.village || farmer.district ? (
          <div className="meta">{[farmer.village, farmer.district].filter(Boolean).join(' · ')}</div>
        ) : null}
        <div className={link ? 'age ok' : 'meta'}>{link ? tr.web.linked : tr.web.notLinked}</div>
      </div>
      {!link ? <WebLinkCard farmerId={farmerId} /> : null}
      <NetworkError show={failed} />
      <h3>
        {tr.fields.title} · {tr.web.farmerFields(fields.length)}
      </h3>
      {fields.length === 0 ? <p>{tr.fields.empty}</p> : null}
      {fields.map((f) => (
        <VisitRow key={f.fieldId} item={f} showFarmer={false} />
      ))}
      <h3>{tr.web.farmerPlans}</h3>
      {plans.length === 0 ? <p>{tr.web.farmerPlansEmpty}</p> : null}
      {plans.map((p) => (
        <PlanRow key={p.planId} p={p} showDate showFarmer={false} />
      ))}
      <ActiveToggle farmer={farmer} onDone={load} />
    </section>
  );
}

/** Tek düğme "Pasife al" / "Aktif yap" (ISTEKLER 31); pasife almadan önce onay. */
function ActiveToggle({ farmer, onDone }: { farmer: Farmer; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (active: boolean) => {
    if (
      !active &&
      !window.confirm(`${tr.farmers.deactivateTitle(farmer.fullName)}\n\n${tr.farmers.deactivateText}`)
    )
      return;
    setBusy(true);
    setError(null);
    const r = await setFarmerActive(getSupabase(), farmer.id, active);
    setBusy(false);
    if (!r.ok) return setError(tr.farmers.errors[r.error]);
    onDone();
  };
  return (
    <>
      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : null}
      {farmer.inactive ? (
        <button type="button" className="big primary" disabled={busy} onClick={() => run(true)}>
          {busy ? tr.common.loading : tr.farmers.activate}
        </button>
      ) : (
        <button type="button" className="big secondary cancel" disabled={busy} onClick={() => run(false)}>
          {busy ? tr.common.loading : tr.farmers.deactivate}
        </button>
      )}
    </>
  );
}

/** Arazi detayı: bilgiler, konum (yol tarifi), sezonlar, son ziyaret + geçmiş, bu arazinin planları. */
export function FieldDetail({ dealerId, fieldId }: { dealerId: string; fieldId: string }) {
  const fn = useCallback(async () => {
    const supabase = getSupabase();
    const field = await getField(supabase, fieldId);
    if (!field) return null;
    const [farmer, seasons, visits, plans] = await Promise.all([
      getFarmer(supabase, field.farmerId),
      listSeasons(supabase, fieldId),
      listVisitsForField(supabase, fieldId),
      listPlans(supabase, { dealerId, fieldId }),
    ]);
    return { field, farmer, seasons, visits, plans };
  }, [dealerId, fieldId]);
  const { data, failed, load } = useLoad<{
    field: Field;
    farmer: Farmer | null;
    seasons: Season[];
    visits: Visit[];
    plans: PlanListItem[];
  } | null>(fn);
  useLive(
    `web-arazi-${fieldId}`,
    [
      { table: 'fields', filter: `id=eq.${fieldId}` },
      { table: 'seasons', filter: `field_id=eq.${fieldId}` },
      { table: 'visits', filter: `field_id=eq.${fieldId}` },
      { table: 'fertilization_plans', filter: `field_id=eq.${fieldId}` },
      { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
    ],
    load,
  );

  if (data === undefined)
    return (
      <>
        <Back />
        <NetworkError show={failed} />
        {!failed ? <p>{tr.common.loading}</p> : null}
      </>
    );
  if (data === null)
    return (
      <>
        <Back />
        <div className="notice error">{tr.fields.notFound}</div>
      </>
    );
  const { field, farmer, seasons, visits, plans } = data;
  const age = visitAge(visits[0]?.visitedAt ?? null);
  const hasLocation = field.latitude !== null && field.longitude !== null;
  return (
    <section className="plans" aria-label={field.name}>
      <Back />
      <h2>{field.name}</h2>
      {farmer ? (
        <a className="link-inline" href={href('ciftciler', farmer.id)}>
          {farmer.fullName}
        </a>
      ) : null}
      <div className="card">
        <div>
          {[field.crop, field.areaDecare ? tr.fields.areaShort(formatAreaNumber(field.areaDecare)) : null]
            .filter(Boolean)
            .join(' · ')}
        </div>
        {field.variety ? <div className="meta">{tr.web.variety(field.variety)}</div> : null}
        {field.plantedOn ? <div className="meta">{tr.web.planted(formatTrDate(field.plantedOn))}</div> : null}
        {field.notes ? <div className="meta">{field.notes}</div> : null}
      </div>
      <h3>{tr.fields.location}</h3>
      {hasLocation ? (
        <a
          className="link-button"
          href={`https://www.google.com/maps/dir/?api=1&destination=${field.latitude},${field.longitude}`}
          target="_blank"
          rel="noreferrer"
        >
          {tr.fields.directions}
        </a>
      ) : (
        <p>{tr.fields.noLocation}</p>
      )}
      <NetworkError show={failed} />
      <h3>{tr.visits.lastVisit}</h3>
      <p className={isVisitStale(age) ? 'age stale' : 'age'}>{visitAgeText(age)}</p>
      <h3>{tr.visits.history}</h3>
      {visits.length === 0 ? <p>{tr.visits.historyEmpty}</p> : null}
      {visits.map((v) => (
        <div key={v.id} className="card">
          <div>
            {tr.visits.historyLine(
              formatTrDateOfTimestamp(v.visitedAt),
              formatTrTimeOfTimestamp(v.visitedAt),
            )}
          </div>
          <div className="meta">{tr.visits.by(v.visitorName ?? tr.plan.deletedUser)}</div>
        </div>
      ))}
      {seasons.length > 0 ? (
        <>
          <h3>{tr.fields.seasons}</h3>
          {seasons.map((s) => (
            <div key={s.id} className="card">
              <strong>{s.name}</strong>
              <div className="meta">
                {[s.crop, s.variety, s.startedOn ? formatTrDate(s.startedOn) : null]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
          ))}
        </>
      ) : null}
      <h3>{tr.web.fieldPlans}</h3>
      {plans.length === 0 ? <p>{tr.web.fieldPlansEmpty}</p> : null}
      {plans.map((p) => (
        <PlanRow key={p.planId} p={p} showDate showFarmer={false} />
      ))}
    </section>
  );
}

/**
 * Ziyaret sekmesi: Tümü · Sınırı aşan · Uzun süredir · Hiç gidilmeyen (haritayla aynı 4 durum, günler bayinin
 * Harita renkleri ayarından) + çiftçi/arazi araması (hiç gidilmeyen önce).
 */
export function VisitsPage({ dealerId }: { dealerId: string }) {
  const [filter, setFilter] = useState<VisitToneFilter>('all');
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const fn = useCallback(
    () =>
      Promise.all([
        listFieldVisits(getSupabase(), { dealerId, filter: 'all', query: q }),
        getVisitSettings(getSupabase(), dealerId).catch(() => DEFAULT_VISIT_SETTINGS),
      ]),
    [dealerId, q],
  );
  const { data: raw, failed, load } = useLoad(fn);
  const vs = raw?.[1] ?? DEFAULT_VISIT_SETTINGS;
  const data = raw?.[0].filter((i) => matchesVisitFilter(visitTone(visitAge(i.lastVisitAt), vs), filter));
  useLive(
    `web-ziyaret-${dealerId}`,
    [
      { table: 'visits', filter: `dealer_id=eq.${dealerId}` },
      { table: 'fields', filter: `dealer_id=eq.${dealerId}` },
      { table: 'dealers', filter: `id=eq.${dealerId}` },
    ],
    load,
  );

  return (
    <section className="plans" aria-label={tr.visits.title}>
      <h2>{tr.visits.title}</h2>
      <label className="field">
        {tr.visits.search}
        <input
          type="search"
          value={query}
          placeholder={tr.visits.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {VISIT_TONE_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? 'chip on' : 'chip'}
            onClick={() => setFilter(f)}
          >
            {tr.visits.toneFilters[f]}
          </button>
        ))}
      </div>
      <p className="meta">{tr.visits.toneHint(vs.recentDays, vs.warnDays)}</p>
      <NetworkError show={failed} />
      {data === undefined && !failed ? <p>{tr.common.loading}</p> : null}
      {data ? (
        <p className="count" aria-live="polite">
          {tr.visits.count(data.length)}
        </p>
      ) : null}
      {data?.length === 0 ? (
        <p>{q ? tr.visits.noResult(q) : filter === 'all' ? tr.visits.empty : tr.visits.emptyFilter}</p>
      ) : null}
      {data?.map((v) => (
        <VisitRow key={v.fieldId} item={v} settings={vs} />
      ))}
    </section>
  );
}
