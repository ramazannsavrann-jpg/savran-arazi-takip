import { tr } from '@savran/i18n';
import {
  classifyAudit,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  parseMemberNoInput,
  trFold,
} from '@savran/shared';
import {
  createCentralProduct,
  findMemberByNo,
  ADMIN_FARMER_LIMIT,
  listAllDealers,
  listAllFarmers,
  listAuditLog,
  listProducts,
  PRODUCT_CATEGORIES,
  setDealerSuspended,
  updateCentralProduct,
  type AdminDealer,
  type AdminFarmer,
  type AuditEntry,
  type DealerStatus,
  type MemberLookup,
  type Product,
  type ProductCategory,
} from '@savran/supabase-client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminApplications } from './Dealer';
import { useDebounced, useLive } from './live';
import { go, href } from './route';
import { getSupabase } from './supabase';

type Msg = { kind: 'error' | 'info'; text: string } | null;
const adminError = (k: string) =>
  k in tr.admin.errors ? tr.admin.errors[k as keyof typeof tr.admin.errors] : tr.admin.errors.unknown;
const when = (ts: string) => `${formatTrDateOfTimestamp(ts)} ${formatTrTimeOfTimestamp(ts)}`;

function Message({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <div className={`notice ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'}>
      {msg.text}
    </div>
  );
}

export type AdminTab = 'basvurular' | 'bayiler' | 'ciftciler' | 'uye' | 'katalog' | 'kayitlar';
export const ADMIN_TABS: [AdminTab, string][] = [
  ['basvurular', tr.admin.tabs.applications],
  ['bayiler', tr.admin.tabs.dealers],
  ['ciftciler', tr.admin.tabs.farmers],
  ['uye', tr.admin.tabs.member],
  ['katalog', tr.admin.tabs.catalog],
  ['kayitlar', tr.admin.tabs.audit],
];

/** Yönetici paneli sekme içeriği. Yetki sunucuda (RLS); yönetici bayilerin çiftçi/plan verisini görmez. */
export function AdminPanel({ tab, id = '' }: { tab: AdminTab; id?: string }) {
  if (tab === 'bayiler') return <DealersAdmin />;
  if (tab === 'ciftciler') return <FarmersAdmin dealerId={id} />;
  if (tab === 'uye') return <MemberSearch />;
  if (tab === 'katalog') return <CentralCatalog />;
  if (tab === 'kayitlar') return <AuditLog />;
  return <AdminApplications />;
}

// ---------------------------------------------------------------------------
// Bayiler
// ---------------------------------------------------------------------------

type DealerFilter = 'all' | DealerStatus;

function DealersAdmin() {
  const [dealers, setDealers] = useState<AdminDealer[] | null>(null);
  const [filter, setFilter] = useState<DealerFilter>('all');
  const [query, setQuery] = useState('');
  const q = trFold(useDebounced(query.trim()));
  const [msg, setMsg] = useState<Msg>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    listAllDealers(getSupabase())
      .then(setDealers)
      .catch(() => setMsg({ kind: 'error', text: tr.admin.errors.network }));
  }, []);
  useEffect(load, [load]);
  useLive('yonetim-bayiler', [{ table: 'dealers' }, { table: 'dealer_members' }], load);

  const change = async (d: AdminDealer, suspend: boolean) => {
    setBusyId(d.dealerId);
    setMsg(null);
    const r = await setDealerSuspended(getSupabase(), d.dealerId, suspend);
    setBusyId(null);
    setConfirmId(null);
    if (!r.ok) return setMsg({ kind: 'error', text: adminError(r.error) });
    setMsg({
      kind: 'info',
      text: suspend ? tr.admin.dealers.suspended(d.name) : tr.admin.dealers.reactivated(d.name),
    });
    load();
  };

  const shown = (dealers ?? []).filter(
    (d) =>
      (filter === 'all' || d.status === filter) &&
      (!q ||
        (
          trFold([d.name, d.city, d.district, d.ownerName, d.ownerMemberNo].filter(Boolean).join(' ')) ?? ''
        ).includes(q)),
  );
  const filters: DealerFilter[] = ['all', 'active', 'pending', 'suspended', 'rejected'];

  return (
    <section className="plans" aria-label={tr.admin.dealers.title}>
      <h2>{tr.admin.dealers.title}</h2>
      <label className="field">
        {tr.admin.dealers.search}
        <input
          type="search"
          value={query}
          placeholder={tr.admin.dealers.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? 'chip on' : 'chip'}
            onClick={() => setFilter(f)}
          >
            {tr.admin.dealers.filters[f]}
          </button>
        ))}
      </div>
      <Message msg={msg} />
      {dealers === null ? <p>{tr.common.loading}</p> : null}
      {dealers ? (
        <p className="count" aria-live="polite">
          {tr.admin.dealers.count(shown.length)}
        </p>
      ) : null}
      {dealers && shown.length === 0 ? (
        <p>{q ? tr.admin.dealers.noResult(query.trim()) : tr.admin.dealers.empty}</p>
      ) : null}
      {shown.map((d) => (
        <div key={d.dealerId} className="card stack">
          <span className="plan-top">
            <strong>{d.name}</strong>
            <span className={`status ${d.status}`}>{tr.admin.dealers.status[d.status]}</span>
          </span>
          <span className="meta">{[d.phone, d.district, d.city].filter(Boolean).join(' · ')}</span>
          <span className="meta">
            {d.ownerName || d.ownerMemberNo
              ? tr.admin.dealers.owner(d.ownerName ?? '—', d.ownerMemberNo ?? '—')
              : tr.admin.dealers.noOwner}
            {' · '}
            {tr.admin.dealers.members(d.memberCount)}
            {' · '}
            {tr.admin.dealers.appliedOn(formatTrDateOfTimestamp(d.createdAt))}
          </span>
          {d.farmerCount > 0 ? (
            <a className="link-inline" href={href('yonetim', 'ciftciler', d.dealerId)}>
              {tr.admin.dealers.showFarmers} ({tr.admin.dealers.farmers(d.farmerCount)})
            </a>
          ) : (
            <span className="meta">{tr.admin.dealers.farmers(0)}</span>
          )}
          {d.status === 'active' && confirmId !== d.dealerId ? (
            <button type="button" className="big secondary" onClick={() => setConfirmId(d.dealerId)}>
              {tr.admin.dealers.suspend}
            </button>
          ) : null}
          {d.status === 'active' && confirmId === d.dealerId ? (
            <>
              <div className="notice error">{tr.admin.dealers.confirmSuspend(d.name)}</div>
              <div className="row">
                <button
                  type="button"
                  className="big danger"
                  disabled={busyId === d.dealerId}
                  onClick={() => void change(d, true)}
                >
                  {tr.admin.dealers.confirmYes}
                </button>
                <button type="button" className="big secondary" onClick={() => setConfirmId(null)}>
                  {tr.admin.dealers.confirmNo}
                </button>
              </div>
            </>
          ) : null}
          {d.status === 'suspended' ? (
            <button
              type="button"
              className="big primary"
              disabled={busyId === d.dealerId}
              onClick={() => void change(d, false)}
            >
              {tr.admin.dealers.reactivate}
            </button>
          ) : null}
        </div>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Çiftçiler (bütün bayiler; yalnız okuma — KARARLAR 43)
// ---------------------------------------------------------------------------

function FarmersAdmin({ dealerId }: { dealerId: string }) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const [farmers, setFarmers] = useState<AdminFarmer[] | null>(null);
  const [dealers, setDealers] = useState<AdminDealer[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    listAllDealers(getSupabase())
      .then(setDealers)
      .catch(() => setDealers([]));
  }, []);
  const load = useCallback(() => {
    listAllFarmers(getSupabase(), { query: q, dealerId: dealerId || undefined })
      .then((list) => {
        setFarmers(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [q, dealerId]);
  useEffect(load, [load]);
  useLive('yonetim-ciftciler', [{ table: 'farmers' }, { table: 'farmer_links' }, { table: 'fields' }], load);

  return (
    <section className="plans" aria-label={tr.admin.farmers.title}>
      <h2>{tr.admin.farmers.title}</h2>
      <p className="meta">{tr.admin.farmers.hint}</p>
      <label className="field">
        {tr.admin.farmers.dealer}
        <select
          value={dealerId}
          onChange={(e) =>
            e.target.value ? go('yonetim', 'ciftciler', e.target.value) : go('yonetim', 'ciftciler')
          }
        >
          <option value="">{tr.admin.farmers.allDealers}</option>
          {dealers.map((d) => (
            <option key={d.dealerId} value={d.dealerId}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {tr.admin.farmers.search}
        <input
          type="search"
          value={query}
          placeholder={tr.admin.farmers.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {failed ? (
        <div className="notice error" role="alert">
          {tr.admin.errors.network}
        </div>
      ) : null}
      {farmers === null && !failed ? <p>{tr.common.loading}</p> : null}
      {farmers ? (
        <p className="count" aria-live="polite">
          {tr.admin.farmers.count(farmers.length)}
        </p>
      ) : null}
      {farmers?.length === 0 ? <p>{q ? tr.admin.farmers.noResult(q) : tr.admin.farmers.empty}</p> : null}
      {farmers?.map((f) => (
        <div key={f.farmerId} className="card stack">
          <span className="plan-top">
            <strong>{f.fullName}</strong>
            <span className={f.linked ? 'status active' : 'status'}>
              {f.linked ? tr.admin.farmers.linked : tr.admin.farmers.notLinked}
            </span>
          </span>
          <span>{f.phone}</span>
          {f.village || f.district ? (
            <span className="meta">{[f.village, f.district].filter(Boolean).join(' · ')}</span>
          ) : null}
          <span className="meta">
            {tr.admin.farmers.dealerLine(f.dealerName)}
            {' · '}
            {tr.admin.farmers.fields(f.fieldCount)}
            {' · '}
            {tr.admin.farmers.registered(formatTrDateOfTimestamp(f.createdAt))}
          </span>
        </div>
      ))}
      {farmers && farmers.length >= ADMIN_FARMER_LIMIT ? (
        <p className="meta">{tr.admin.farmers.tooMany}</p>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Üye no arama
// ---------------------------------------------------------------------------

function MemberSearch() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<MemberLookup | null | undefined>(undefined);
  const [searched, setSearched] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const no = parseMemberNoInput(input);
    if (!no) {
      setResult(undefined);
      return setMsg({ kind: 'error', text: tr.admin.member.invalid });
    }
    setBusy(true);
    try {
      setResult(await findMemberByNo(getSupabase(), no));
      setSearched(no);
    } catch {
      setMsg({ kind: 'error', text: tr.admin.errors.network });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="plans" aria-label={tr.admin.member.title}>
      <h2>{tr.admin.member.title}</h2>
      <form onSubmit={submit} className="stack" noValidate>
        <label className="field">
          {tr.admin.member.label}
          <input
            value={input}
            placeholder={tr.admin.member.placeholder}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <button type="submit" className="big primary" disabled={busy}>
          {busy ? tr.common.loading : tr.admin.member.search}
        </button>
      </form>
      <Message msg={msg} />
      {result === null ? <div className="notice info">{tr.admin.member.notFound(searched)}</div> : null}
      {result ? (
        <div className="card stack">
          <strong className="row-title">{result.memberNo}</strong>
          <span>{tr.admin.member.name(result.fullName ?? '—')}</span>
          <span className="meta">
            {tr.admin.member.registered(formatTrDateOfTimestamp(result.createdAt))}
          </span>
          {result.isAdmin ? <span className="status active">{tr.admin.member.admin}</span> : null}
          {result.memberships.length === 0 ? <span>{tr.admin.member.noDealer}</span> : null}
          {result.memberships.map((m, i) => (
            <span key={i}>
              {m.dealerName} · {tr.admin.member.role[m.role]}
              {m.isActive ? '' : ` (${tr.admin.member.removed})`}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Merkezi katalog
// ---------------------------------------------------------------------------

type Draft = { id: string | null; category: ProductCategory; displayName: string; formula: string };

function CentralCatalog() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const [draft, setDraft] = useState<Draft | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    listProducts(getSupabase(), { category: category ?? undefined, query: q, includeInactive: true })
      .then((list) => setProducts(list.filter((p) => !p.own)))
      .catch(() => setMsg({ kind: 'error', text: tr.admin.errors.network }));
  }, [category, q]);
  useEffect(load, [load]);
  useLive('yonetim-katalog', [{ table: 'products' }], load);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.displayName.trim().length < 1) return setNameError(tr.catalog.validation.nameRequired);
    setNameError(null);
    setBusy(true);
    setMsg(null);
    const input = {
      category: draft.category,
      displayName: draft.displayName,
      formula: draft.formula,
      defaultUnit: 'kg' as const,
    };
    const supabase = getSupabase();
    const r = draft.id
      ? await updateCentralProduct(supabase, draft.id, {
          category: input.category,
          displayName: input.displayName,
          formula: input.formula,
        })
      : await createCentralProduct(supabase, input);
    setBusy(false);
    if (!r.ok)
      return setMsg({
        kind: 'error',
        text: r.error === 'duplicate' ? tr.admin.catalog.duplicate : adminError(r.error),
      });
    setDraft(null);
    setMsg({ kind: 'info', text: tr.admin.catalog.saved });
    load();
  };

  const toggle = async (p: Product) => {
    setMsg(null);
    const r = await updateCentralProduct(getSupabase(), p.id, { isActive: !p.isActive });
    if (!r.ok) return setMsg({ kind: 'error', text: adminError(r.error) });
    setMsg({ kind: 'info', text: p.isActive ? tr.catalog.removed : tr.catalog.restored });
    load();
  };

  if (draft)
    return (
      <form
        onSubmit={save}
        className="plans"
        noValidate
        aria-label={draft.id ? tr.admin.catalog.editTitle : tr.admin.catalog.newTitle}
      >
        <h2>{draft.id ? tr.admin.catalog.editTitle : tr.admin.catalog.newTitle}</h2>
        <Message msg={msg} />
        <label className="field">
          {tr.catalog.category}
          <select
            value={draft.category}
            onChange={(e) => setDraft({ ...draft, category: e.target.value as ProductCategory })}
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {tr.catalog.categories[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {tr.catalog.name}
          <input
            value={draft.displayName}
            placeholder={tr.catalog.namePlaceholder}
            aria-invalid={nameError ? true : undefined}
            onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
          />
          {nameError ? (
            <span className="field-error" role="alert">
              {nameError}
            </span>
          ) : null}
        </label>
        <label className="field">
          {tr.catalog.formula} <span className="field-hint">{tr.catalog.optional}</span>
          <input
            value={draft.formula}
            placeholder={tr.catalog.formulaPlaceholder}
            onChange={(e) => setDraft({ ...draft, formula: e.target.value })}
          />
        </label>
        <button type="submit" className="big primary" disabled={busy}>
          {busy ? tr.common.loading : tr.catalog.save}
        </button>
        <button type="button" className="big secondary" onClick={() => setDraft(null)}>
          {tr.admin.dealers.confirmNo}
        </button>
      </form>
    );

  return (
    <section className="plans" aria-label={tr.admin.catalog.title}>
      <h2>{tr.admin.catalog.title}</h2>
      <div className="notice info">{tr.admin.catalog.hint}</div>
      <button
        type="button"
        className="big primary"
        onClick={() => {
          setMsg(null);
          setNameError(null);
          setDraft({ id: null, category: category ?? 'npk', displayName: '', formula: '' });
        }}
      >
        {tr.admin.catalog.add}
      </button>
      <label className="field">
        {tr.catalog.search}
        <input
          type="search"
          value={query}
          placeholder={tr.catalog.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        <button
          type="button"
          className={category === null ? 'chip on' : 'chip'}
          onClick={() => setCategory(null)}
        >
          {tr.catalog.all}
        </button>
        {PRODUCT_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={category === c ? 'chip on' : 'chip'}
            onClick={() => setCategory(c)}
          >
            {tr.catalog.categories[c]}
          </button>
        ))}
      </div>
      <Message msg={msg} />
      {products === null ? <p>{tr.common.loading}</p> : null}
      {products?.length === 0 ? <p>{tr.catalog.empty}</p> : null}
      {products?.map((p) => (
        <div key={p.id} className={p.isActive ? 'card stack' : 'card stack inactive'}>
          <span className="plan-top">
            <strong>{p.displayName}</strong>
            {p.isActive ? null : <span className="status suspended">{tr.catalog.inactive}</span>}
          </span>
          <span className="meta">
            {[tr.catalog.categories[p.category], p.formula].filter(Boolean).join(' · ')}
          </span>
          <div className="row">
            <button
              type="button"
              className="big secondary"
              onClick={() => {
                setMsg(null);
                setNameError(null);
                setDraft({
                  id: p.id,
                  category: p.category,
                  displayName: p.displayName,
                  formula: p.formula ?? '',
                });
              }}
            >
              {tr.admin.catalog.edit}
            </button>
            <button type="button" className="big secondary" onClick={() => void toggle(p)}>
              {p.isActive ? tr.catalog.remove : tr.catalog.restore}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Erişim kayıtları
// ---------------------------------------------------------------------------

export function auditText(e: Pick<AuditEntry, 'action' | 'targetTable' | 'details'>): string {
  const k = classifyAudit(e);
  if (k.kind === 'other') return tr.admin.audit.kinds.other(k.action, k.table);
  return tr.admin.audit.kinds[k.kind](k.name || '—');
}

function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    listAuditLog(getSupabase())
      .then((list) => {
        setEntries(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  useLive('yonetim-kayitlar', [{ table: 'dealers' }, { table: 'products' }], load);

  return (
    <section className="plans" aria-label={tr.admin.audit.title}>
      <h2>{tr.admin.audit.title}</h2>
      <p className="meta">{tr.admin.audit.hint}</p>
      {failed ? (
        <div className="notice error" role="alert">
          {tr.admin.errors.network}
        </div>
      ) : null}
      {entries === null && !failed ? <p>{tr.common.loading}</p> : null}
      {entries?.length === 0 ? <p>{tr.admin.audit.empty}</p> : null}
      {entries?.map((e) => (
        <div key={e.id} className="card stack">
          <strong>{auditText(e)}</strong>
          <span className="meta">
            {when(e.createdAt)}
            {e.adminName || e.adminMemberNo
              ? ` · ${tr.admin.audit.by(e.adminName ?? '—', e.adminMemberNo ?? '—')}`
              : ''}
          </span>
        </div>
      ))}
    </section>
  );
}
