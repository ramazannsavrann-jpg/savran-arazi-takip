import { tr } from '@savran/i18n';
import {
  addDays,
  amountPerDecareParts,
  formatNumberTr,
  formatTrDate,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  istanbulToday,
  planStatus,
} from '@savran/shared';
import { getPlanDetail, listPlans, type PlanDetail, type PlanListItem } from '@savran/supabase-client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabase } from './supabase';

/**
 * Web — bayi Planlar görünümü (salt okunur; plan yazma mobilde). Bugün · Dün · Tarih + çiftçi araması;
 * iptaller hariç. Telefonda yazılan/gönderilen/iptal edilen plan sayfa yenilemeden gelir (Realtime, RLS).
 * Tam bayi web görünümü Faz 14'te.
 */
export function DealerPlans({ dealerId }: { dealerId: string }) {
  const [day, setDay] = useState(istanbulToday());
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [plans, setPlans] = useState<PlanListItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(() => {
    const mine = ++seq.current;
    listPlans(getSupabase(), { dealerId, day: debounced ? null : day, query: debounced })
      .then((list) => {
        if (mine !== seq.current) return;
        setPlans(list);
        setFailed(false);
      })
      .catch(() => mine === seq.current && setFailed(true));
  }, [dealerId, day, debounced]);

  useEffect(() => {
    load();
    const supabase = getSupabase();
    const channel = supabase
      .channel(`web-planlar-${dealerId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fertilization_plans', filter: `dealer_id=eq.${dealerId}` },
        load,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
        load,
      )
      .on('system', {}, (p: { extension?: string; status?: string }) => {
        if (p?.extension === 'postgres_changes' && p?.status === 'ok') load();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [dealerId, load]);

  if (openId) return <WebPlanDetail planId={openId} onBack={() => setOpenId(null)} />;

  const today = istanbulToday();
  const yesterday = addDays(today, -1);
  const label =
    day === today ? tr.plan.list.today : day === yesterday ? tr.plan.list.yesterday : formatTrDate(day);

  return (
    <section className="plans" aria-label={tr.plan.title}>
      <h2>{tr.plan.title}</h2>
      <label className="field">
        {tr.plan.list.search}
        <input
          type="search"
          value={query}
          placeholder={tr.plan.list.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {!debounced ? (
        <div className="chips">
          <button type="button" className={day === today ? 'chip on' : 'chip'} onClick={() => setDay(today)}>
            {tr.plan.list.today}
          </button>
          <button
            type="button"
            className={day === yesterday ? 'chip on' : 'chip'}
            onClick={() => setDay(yesterday)}
          >
            {tr.plan.list.yesterday}
          </button>
          <label className={day !== today && day !== yesterday ? 'chip on' : 'chip'}>
            {tr.plan.list.pickDate}
            <input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
          </label>
        </div>
      ) : null}
      {failed ? (
        <div className="notice error" role="alert">
          {tr.plan.errors.network}
        </div>
      ) : null}
      {plans ? (
        <p className="count" aria-live="polite">
          {debounced ? tr.plan.list.searchTitle(plans.length) : tr.plan.list.dayTitle(label, plans.length)}
        </p>
      ) : null}
      {plans?.length === 0 ? (
        <p>{debounced ? tr.plan.list.noResult(debounced) : tr.plan.list.emptyDay(label)}</p>
      ) : null}
      {plans?.map((p) => (
        <button type="button" key={p.planId} className="card plan-row" onClick={() => setOpenId(p.planId)}>
          <span className="plan-top">
            <strong>{p.farmerName}</strong>
            <span>
              {debounced ? `${formatTrDateOfTimestamp(p.activityAt)} ` : ''}
              {formatTrTimeOfTimestamp(p.activityAt)}
            </span>
          </span>
          <span>{[p.fieldName, p.crop].filter(Boolean).join(' · ')}</span>
          {p.authorName ? <span className="meta">{tr.plan.writtenBy(p.authorName)}</span> : null}
          <span className="meta">
            {tr.plan.status[planStatus(p)]}
            {p.versionNo > 1 ? ` · ${tr.plan.version(p.versionNo)}` : ''}
          </span>
        </button>
      ))}
    </section>
  );
}

function WebPlanDetail({ planId, onBack }: { planId: string; onBack: () => void }) {
  const [plan, setPlan] = useState<PlanDetail | null | undefined>(undefined);
  const load = useCallback(() => {
    getPlanDetail(getSupabase(), planId)
      .then(setPlan)
      .catch(() => setPlan(null));
  }, [planId]);
  useEffect(() => {
    load();
    const supabase = getSupabase();
    const channel = supabase
      .channel(`web-plan-${planId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fertilization_plans', filter: `id=eq.${planId}` },
        load,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'plan_versions', filter: `plan_id=eq.${planId}` },
        load,
      )
      .on('system', {}, (p: { extension?: string; status?: string }) => {
        if (p?.extension === 'postgres_changes' && p?.status === 'ok') load();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [planId, load]);

  if (plan === undefined) return <p>{tr.common.loading}</p>;
  const back = (
    <button type="button" className="link left" onClick={onBack}>
      {tr.common.back}
    </button>
  );
  if (!plan)
    return (
      <>
        <div className="notice error">{tr.plan.notFound}</div>
        {back}
      </>
    );
  const v = plan.version;
  return (
    <section className="plans" aria-label={tr.plan.title}>
      {back}
      <h2>{plan.farmerName}</h2>
      <p className="meta">
        {[
          plan.fieldName,
          plan.crop,
          plan.areaDecare ? tr.fields.areaShort(formatNumberTr(plan.areaDecare)) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <p className="meta">
        {tr.plan.version(v.versionNo)} ·{' '}
        {plan.status === 'cancelled' ? tr.plan.status.cancelled : tr.plan.status[planStatus(v)]}
      </p>
      {plan.stages.map((st) => (
        <div className="stage" key={st.id}>
          <div className="stage-strip">{tr.plan.stage(st.stageNo)}</div>
          {st.items.map((it) => {
            const a = amountPerDecareParts(it.dose, it.unit);
            return (
              <div className="stage-row" key={it.id}>
                <span>
                  <strong>{it.productName}</strong>
                  {it.brand ? <span className="meta"> · {it.brand}</span> : null}
                </span>
                <span className="amount">
                  {a.main}
                  <small>{a.suffix}</small>
                </span>
              </div>
            );
          })}
        </div>
      ))}
      {v.note ? (
        <div className="card">
          <strong>{tr.plan.note}</strong>
          <div>{v.note}</div>
        </div>
      ) : null}
    </section>
  );
}
