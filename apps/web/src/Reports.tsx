import { tr } from '@savran/i18n';
import {
  buildReport,
  buildReportText,
  daysBetween,
  formatDateTr,
  formatNumberTr,
  formatTrDateOfTimestamp,
  istanbulToday,
  reportRange,
  type ReportData,
  type ReportField,
  type ReportPeriod,
  type ReportPlan,
} from '@savran/shared';
import { getDealerReport } from '@savran/supabase-client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { href } from './route';
import { getSupabase } from './supabase';

/** Raporlar (web; mobildekiyle aynı hesap — KARARLAR 76): satıra dokununca ayrıntı listesi altında açılır. */
export function ReportsPage({ dealerId, dealerName }: { dealerId: string; dealerName: string }) {
  const t = tr.reports;
  const today = istanbulToday();
  const [period, setPeriod] = useState<ReportPeriod>('week');
  const [range, setRange] = useState<[string, string]>([today, today]);
  const [person, setPerson] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ key: string; data: ReportData | null } | null>(null);
  const [from, to] = period === 'range' ? range : reportRange(period, today);
  const valid = from <= to && daysBetween(from, to) <= 366;

  const key = `${dealerId}:${from}:${to}`;
  useEffect(() => {
    if (!valid) return;
    let alive = true;
    getDealerReport(getSupabase(), dealerId, from, to)
      .then((data) => alive && setLoaded({ key, data }))
      .catch(() => alive && setLoaded({ key, data: null }));
    return () => {
      alive = false;
    };
  }, [dealerId, from, to, valid, key]);
  const current = loaded?.key === key ? loaded : null;
  const data = current?.data ?? null;
  const failed = current !== null && current.data === null;
  const r = useMemo(() => (data && valid ? buildReport(data, person) : null), [data, person, valid]);

  const name = (id: string | null) =>
    (id ? data?.people.find((p) => p.id === id)?.name : null) ?? tr.plan.deletedUser;
  const people = (data?.people ?? []).filter((p) => p.active || data!.plans.some((x) => x.by === p.id));
  const periodText = from === to ? formatDateTr(from) : `${formatDateTr(from)} – ${formatDateTr(to)}`;

  const plan = (p: ReportPlan) => (
    <a key={p.id} className="card plan-row" href={href(p.cancelled ? 'iptal' : 'planlar', p.id)}>
      <strong>{p.farmer ?? t.guest}</strong>
      <span>{[p.field, formatTrDateOfTimestamp(p.at)].filter(Boolean).join(' · ')}</span>
      <span className="meta">{tr.plan.writtenBy(name(p.by))}</span>
    </a>
  );
  const field = (f: ReportField) => (
    <a key={f.id} className="card plan-row" href={href('araziler', f.id)}>
      <strong>{f.farmer}</strong>
      <span>
        {[f.name, f.crop, f.area ? tr.whatsapp.area(formatNumberTr(f.area)) : null]
          .filter(Boolean)
          .join(' · ')}
      </span>
      <span className="meta">
        {f.lastVisit ? t.lastVisit(formatTrDateOfTimestamp(f.lastVisit)) : t.never}
      </span>
    </a>
  );
  const visits = r?.visits.map((v, i) => (
    <a key={`${v.field.id}-${i}`} className="card plan-row" href={href('araziler', v.field.id)}>
      <strong>{v.field.farmer}</strong>
      <span>
        {v.field.name} · {formatTrDateOfTimestamp(v.at)}
      </span>
      <span className="meta">{tr.visits.by(name(v.by))}</span>
    </a>
  ));

  return (
    <section className="plans" aria-label={t.title}>
      <h2>{t.title}</h2>
      <div className="chips">
        {(['today', 'week', 'month', 'range'] as const).map((p) => (
          <button
            key={p}
            type="button"
            className={period === p ? 'chip on' : 'chip'}
            aria-pressed={period === p}
            onClick={() => setPeriod(p)}
          >
            {t.periods[p]}
          </button>
        ))}
      </div>
      {period === 'range' ? (
        <div className="row">
          <label className="field">
            {t.from}
            <input
              type="date"
              max={today}
              value={range[0]}
              onChange={(e) => e.target.value && setRange([e.target.value, range[1]])}
            />
          </label>
          <label className="field">
            {t.to}
            <input
              type="date"
              max={today}
              value={range[1]}
              onChange={(e) => e.target.value && setRange([range[0], e.target.value])}
            />
          </label>
        </div>
      ) : null}
      {people.length > 1 ? (
        <div className="chips" role="group" aria-label={t.who}>
          <button type="button" className={person ? 'chip' : 'chip on'} onClick={() => setPerson(null)}>
            {t.everyone}
          </button>
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              className={person === p.id ? 'chip on' : 'chip'}
              onClick={() => setPerson(p.id)}
            >
              {p.name ?? '—'}
            </button>
          ))}
        </div>
      ) : null}
      {!valid ? <div className="notice error">{t.rangeInvalid}</div> : null}
      {failed ? <div className="notice error">{t.failed}</div> : null}
      {!r && valid && !failed ? <p>{tr.common.loading}</p> : null}
      {r ? (
        <>
          <Group title={t.visits}>
            <Line label={t.visitedFarmers} value={r.visitedFarmers}>
              {visits}
            </Line>
            <Line label={t.visitedFields} value={r.visitedFields}>
              {visits}
            </Line>
            <Line label={t.unvisited} value={r.unvisited.length}>
              {person ? <p className="meta">{t.unvisitedHint(name(person))}</p> : null}
              {r.unvisited.map(field)}
            </Line>
          </Group>
          <Group title={t.plans}>
            <Line label={t.written} value={r.written.length}>
              {r.written.map(plan)}
            </Line>
            <Line label={t.sent} value={r.sent.length}>
              {r.sent.map(plan)}
            </Line>
            <Line label={t.cancelled} value={r.cancelled.length}>
              {r.cancelled.map(plan)}
            </Line>
          </Group>
          {person === null && r.byPerson.length > 0 ? (
            <Group title={t.byPerson}>
              {r.byPerson.map((p) => (
                <Line key={p.id ?? '-'} label={name(p.id)} value={t.planCount(p.plans.length)}>
                  {p.plans.map(plan)}
                </Line>
              ))}
            </Group>
          ) : null}
          {r.products.length > 0 ? (
            <Group title={t.products}>
              {r.products.map((p) => (
                <Line key={p.name} label={p.name} value={t.inPlans(p.plans.length)}>
                  {p.plans.map(plan)}
                </Line>
              ))}
            </Group>
          ) : null}
          {r.crops.length > 0 ? (
            <Group title={t.crops}>
              {person ? <p className="meta">{t.cropsHint}</p> : null}
              {r.crops.map((c) => (
                <Line
                  key={c.crop ?? '-'}
                  label={c.crop ?? t.noCrop}
                  value={t.cropLine(c.fields.length, formatNumberTr(c.area))}
                >
                  {c.fields.map(field)}
                </Line>
              ))}
            </Group>
          ) : null}
          <a
            className="big primary link-button"
            target="_blank"
            rel="noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(
              buildReportText(
                r,
                { dealerName, period: periodText, person: person ? name(person) : null },
                t,
                (n) => formatNumberTr(n),
              ),
            )}`}
          >
            {t.share}
          </a>
        </>
      ) : null}
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card report-group">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function Line({ label, value, children }: { label: string; value: string | number; children?: ReactNode }) {
  const t = tr.reports;
  return (
    <details className="report-line">
      <summary>
        <span>{label}</span>
        <strong>{value}</strong>
      </summary>
      <div className="report-detail">{value === 0 ? <p className="meta">{t.none}</p> : children}</div>
    </details>
  );
}
