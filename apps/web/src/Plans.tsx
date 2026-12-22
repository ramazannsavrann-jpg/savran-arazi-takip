import { stageColor } from '@savran/theme';
import { tr } from '@savran/i18n';
import {
  amountPerDecareParts,
  buildWhatsAppText,
  formatAreaNumber,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  planFarmerLabel,
  planStatus,
} from '@savran/shared';
import {
  getPlanDetail,
  listPlans,
  recordWhatsAppShare,
  sendPlanToFarmer,
  PLAN_LIST_LIMIT,
  type PlanDetail,
  type PlanListItem,
  getFarmerLink,
} from '@savran/supabase-client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CropBox, RowArrow } from './CropImage';
import { usePlanDays } from './plan-days';
import { useDebounced, useLive } from './live';
import { go, href } from './route';
import { getSupabase } from './supabase';

/** Plan satırı: çiftçi, arazi · ürün, yazan, durum. Dokununca plan detayı (#/planlar/<id>). */
export function PlanRow({
  p,
  showDate,
  showFarmer = true,
}: {
  p: PlanListItem;
  showDate?: boolean;
  showFarmer?: boolean;
}) {
  const cancelled = !!p.cancelledAt;
  const status = planStatus(p);
  const draft = !cancelled && status === 'draft';
  return (
    <a className={`card plan-row with-crop${draft ? ' draft' : ''}`} href={href('planlar', p.planId)}>
      <CropBox crop={p.crop} />
      <span className="row-body">
        <span className="plan-top">
          <strong>{showFarmer ? planFarmerLabel(p, tr.plan.guest.label) : p.fieldName}</strong>
          <span>
            {showDate || cancelled ? `${formatTrDateOfTimestamp(p.activityAt)} ` : ''}
            {formatTrTimeOfTimestamp(p.activityAt)}
          </span>
        </span>
        <span>{[showFarmer ? p.fieldName : null, p.crop].filter(Boolean).join(' · ')}</span>
        {cancelled ? null : (
          <span className={`plan-status ${status}`}>
            {`${tr.plan.status[status]}${p.versionNo > 1 ? ` · ${tr.plan.updated}` : ''}`}
          </span>
        )}
        <span className="meta">{tr.plan.writtenBy(p.authorName ?? tr.plan.deletedUser)}</span>
        {cancelled ? (
          <span className="meta">
            {tr.plan.cancelledList.line(
              formatTrDateOfTimestamp(p.cancelledAt),
              formatTrTimeOfTimestamp(p.cancelledAt),
              p.cancelledByName,
            )}
          </span>
        ) : null}
      </span>
      <RowArrow />
    </a>
  );
}

const planTables = (dealerId: string) => [
  { table: 'fertilization_plans', filter: `dealer_id=eq.${dealerId}` },
  { table: 'plan_versions', filter: `dealer_id=eq.${dealerId}` },
];

/**
 * Web — bayi Planlar görünümü (salt okunur; plan yazma mobilde). Bugün · Dün · Tarih aralığı + çiftçi araması.
 * cancelled: "İptal Edilenler" (Tümü · Bugün · Dün · Tarih aralığı). Telefonda yazılan/gönderilen/iptal edilen plan
 * sayfa yenilemeden gelir (Realtime, RLS). İptaller normal listede ve aramada görünmez.
 */
export function DealerPlans({ dealerId, cancelled = false }: { dealerId: string; cancelled?: boolean }) {
  const days = usePlanDays(!cancelled);
  const { from, to } = days;
  const [query, setQuery] = useState('');
  const debounced = useDebounced(query.trim());
  const [plans, setPlans] = useState<PlanListItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);

  const load = useCallback(() => {
    const mine = ++seq.current;
    listPlans(getSupabase(), {
      dealerId,
      day: debounced ? null : from,
      dayTo: to,
      query: debounced,
      cancelled,
    })
      .then((list) => {
        if (mine !== seq.current) return;
        setPlans(list);
        setFailed(false);
      })
      .catch(() => mine === seq.current && setFailed(true));
  }, [dealerId, from, to, debounced, cancelled]);
  useEffect(load, [load]);
  useLive(`web-planlar-${cancelled ? 'iptal' : 'aktif'}-${dealerId}`, planTables(dealerId), load);

  let empty: string = days.empty(tr.plan.list);
  if (debounced) empty = tr.plan.list.noResult(debounced);
  else if (cancelled) empty = from ? days.empty(tr.plan.cancelledList) : tr.plan.cancelledList.empty;

  return (
    <section className="plans" aria-label={cancelled ? tr.plan.cancelled : tr.plan.title}>
      <h2>{cancelled ? tr.plan.cancelled : tr.plan.title}</h2>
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
        <>
          <div className="chips">
            {(cancelled
              ? (['all', 'today', 'yesterday', 'range'] as const)
              : (['today', 'yesterday', 'range'] as const)
            ).map((k) => (
              <button
                key={k}
                type="button"
                className={days.picked === k ? 'chip on' : 'chip'}
                onClick={() => days.choose(k)}
              >
                {
                  {
                    all: tr.plan.cancelledList.all,
                    today: tr.plan.list.today,
                    yesterday: tr.plan.list.yesterday,
                    range: tr.plan.list.pickRange,
                  }[k]
                }
              </button>
            ))}
          </div>
          {days.picked === 'range' ? (
            <div className="date-range">
              <label className="field">
                {tr.plan.list.rangeFrom}
                <input
                  type="date"
                  value={from ?? ''}
                  max={days.today}
                  onChange={(e) => days.setFrom(e.target.value)}
                />
              </label>
              <label className="field">
                {tr.plan.list.rangeTo}
                <input
                  type="date"
                  value={to ?? ''}
                  max={days.today}
                  onChange={(e) => days.setTo(e.target.value)}
                />
              </label>
              <p className="meta">{tr.plan.list.rangeHint}</p>
            </div>
          ) : null}
        </>
      ) : null}
      {failed ? (
        <div className="notice error" role="alert">
          {tr.plan.errors.network}
        </div>
      ) : null}
      {plans === null && !failed ? <p>{tr.common.loading}</p> : null}
      {plans ? (
        <p className="count" aria-live="polite">
          {debounced
            ? tr.plan.list.searchTitle(plans.length)
            : tr.plan.list.dayTitle(days.label, plans.length)}
        </p>
      ) : null}
      {plans?.length === 0 ? <p>{empty}</p> : null}
      {plans?.map((p) => (
        <PlanRow key={p.planId} p={p} showDate={!!debounced || !from || from !== to} />
      ))}
      {plans && plans.length >= PLAN_LIST_LIMIT ? <p className="meta">{tr.plan.list.tooMany}</p> : null}
    </section>
  );
}

/**
 * Plan detayı (canlı). Telefonda düzenlenince/iptal edilince kendiliğinden yenilenir.
 * Bayi buradan da "WhatsApp ile Paylaş" ve "Çiftçiye gönder" yapar (Ramazan, 2026-12-13); yetki sunucuda.
 */
export function WebPlanDetail({ planId }: { planId: string }) {
  const [plan, setPlan] = useState<PlanDetail | null | undefined>(undefined);
  const [busy, setBusy] = useState<'send' | 'share' | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  // Bağlı olmayan çiftçiye "Çiftçiye gönder" gösterilmez (KARARLAR 74).
  const [linked, setLinked] = useState<boolean | undefined>(undefined);
  const linkFarmerId = plan?.farmerId ?? null;
  useEffect(() => {
    if (!linkFarmerId) return;
    getFarmerLink(getSupabase(), linkFarmerId)
      .then((l) => setLinked(!!l))
      .catch(() => setLinked(true));
  }, [linkFarmerId]);
  const load = useCallback(() => {
    getPlanDetail(getSupabase(), planId)
      .then(setPlan)
      .catch(() => setPlan(null));
  }, [planId]);
  useEffect(load, [load]);
  useLive(
    `web-plan-${planId}`,
    [
      { table: 'fertilization_plans', filter: `id=eq.${planId}` },
      { table: 'plan_versions', filter: `plan_id=eq.${planId}` },
    ],
    load,
  );

  const back = (
    <button type="button" className="link left" onClick={() => window.history.back()}>
      {tr.common.back}
    </button>
  );
  if (plan === undefined) return <p>{tr.common.loading}</p>;
  if (!plan)
    return (
      <>
        {back}
        <div className="notice error">{tr.plan.notFound}</div>
      </>
    );
  const v = plan.version;
  const canAct = plan.status === 'active' && v.id === plan.versions[0]?.id;
  const ids = { dealerId: plan.dealerId, planId: plan.id, versionId: v.id };

  const send = async () => {
    setMessage(null);
    setBusy('send');
    const r = await sendPlanToFarmer(getSupabase(), ids);
    setBusy(null);
    setMessage(
      r.ok ? { kind: 'info', text: tr.plan.sentDone } : { kind: 'error', text: tr.plan.errors[r.error] },
    );
    load();
  };
  /** Önce kayıt (sürüm kilitlenir), sonra WhatsApp Web / uygulaması. Pencere tıklamada açılır (açılır pencere engeli). */
  const share = async () => {
    setMessage(null);
    setBusy('share');
    const win = window.open('', '_blank');
    const r = await recordWhatsAppShare(getSupabase(), ids);
    if (!r.ok) {
      win?.close();
      setBusy(null);
      return setMessage({ kind: 'error', text: tr.plan.errors[r.error] });
    }
    const text = buildWhatsAppText(
      {
        farmerName: plan.farmerName ?? '',
        fieldName: plan.fieldName,
        crop: plan.crop,
        areaDecare: plan.areaDecare,
        dealerName: plan.dealerName,
        versionNo: v.versionNo,
        note: v.note,
        stages: plan.stages,
      },
      tr.whatsapp,
      tr.plan.stage,
    );
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (win) win.location.href = url;
    else window.location.href = url;
    setBusy(null);
    setMessage({ kind: 'info', text: tr.plan.shareDone });
    load();
  };

  return (
    <section className="plans" aria-label={tr.plan.title}>
      {back}
      <div className="plan-head">
        <h2>{planFarmerLabel(plan, tr.plan.guest.label)}</h2>
        <CropBox crop={plan.crop} size={48} className="tile" />
      </div>
      <p className="meta">
        {[
          plan.fieldName,
          plan.crop,
          plan.areaDecare ? tr.fields.areaShort(formatAreaNumber(plan.areaDecare)) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <p className="meta">
        {v.versionNo > 1 ? `${tr.plan.updated} · ` : ''}
        {plan.status === 'cancelled' ? tr.plan.status.cancelled : tr.plan.status[planStatus(v)]}
      </p>
      {plan.status === 'cancelled' && plan.cancelledAt ? (
        <div className="notice error">
          {tr.plan.cancelledNotice(formatTrDateOfTimestamp(plan.cancelledAt), null)}
        </div>
      ) : null}
      {plan.stages.length > 1 ? (
        <div className="multi-stage">{tr.plan.multiStage(plan.stages.length)}</div>
      ) : null}
      <div className="card plan-stages">
        {plan.stages.map((st) => (
          <div className="stage" key={st.id} style={{ borderLeftColor: stageColor(st.stageNo) }}>
            <div className="stage-head">
              <strong style={{ color: stageColor(st.stageNo) }}>{tr.plan.stage(st.stageNo)}</strong>
              <small>{tr.plan.perDecareStrip}</small>
            </div>
            {st.items.map((it) => {
              const a = amountPerDecareParts(it.dose, it.unit);
              return (
                <div className="stage-row" key={it.id}>
                  <span>
                    <strong>{it.productName}</strong>
                    {it.brand ? <span className="meta"> · {it.brand}</span> : null}
                  </span>
                  <span className="amount">{a.main}</span>
                </div>
              );
            })}
          </div>
        ))}
        {v.note ? (
          <div className="plan-note">
            <strong>{tr.plan.note}</strong>
            <div>{v.note}</div>
          </div>
        ) : null}
      </div>
      {message ? (
        <div className={`notice ${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>
          {message.text}
        </div>
      ) : null}
      {canAct ? (
        <>
          {!v.sentAt && plan.farmerId && linked === false ? (
            <>
              <div className="notice info">{tr.plan.notLinkedNotice}</div>
              <button type="button" className="big secondary" onClick={() => go('ciftciler', plan.farmerId!)}>
                {tr.plan.giveLinkCode}
              </button>
            </>
          ) : null}
          {/* İki düğme aynı boyda ve ikisi de renkli (KARARLAR 113). */}
          <div className="plan-actions">
            {!v.sentAt && plan.farmerId && linked === true ? (
              <button
                type="button"
                className="big primary"
                disabled={busy !== null}
                onClick={() => void send()}
              >
                {busy === 'send' ? tr.common.loading : tr.plan.sendToFarmer}
              </button>
            ) : null}
            <button
              type="button"
              className="big whatsapp"
              disabled={busy !== null}
              onClick={() => void share()}
            >
              {busy === 'share' ? tr.common.loading : tr.plan.shareWhatsApp}
            </button>
          </div>
          {v.lockedAt ? <p className="meta">{tr.plan.lockedNotice}</p> : null}
          {!plan.farmerId ? <p className="meta">{tr.plan.guest.notice}</p> : null}
        </>
      ) : null}
      {plan.farmerId ? (
        <button type="button" className="big secondary" onClick={() => go('ciftciler', plan.farmerId!)}>
          {tr.web.openFarmer}
        </button>
      ) : null}
    </section>
  );
}
