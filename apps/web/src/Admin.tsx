import { countryList, countryName, tr } from '@savran/i18n';
import {
  classifyAudit,
  daysBetween,
  formatDateTr,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  formatTry,
  isYmd,
  nextSubscriptionStart,
  parseMemberNoInput,
  parseNumberTr,
  SUBSCRIPTION_KINDS,
  SUBSCRIPTION_WARN_DAYS,
  subscriptionEndDate,
  trFold,
  type SubscriptionKind,
  MONTHLY_PRICE_TRY,
  UNLIMITED_FREE_DAYS,
  isUnlimitedFree,
} from '@savran/shared';
import {
  addSubscriptionPeriod,
  adminSubscriptionOverview,
  deleteSubscriptionPeriod,
  listSubscriptionPeriods,
  setSubscriptionsEnforced,
  type SubscriptionPeriod,
  createCentralProduct,
  createSponsor,
  createSponsorProduct,
  listSponsorsAdmin,
  updateSponsor,
  type AdminSponsor,
  findMemberByNo,
  ADMIN_FARMER_LIMIT,
  listAllDealers,
  ADMIN_USER_LIMIT,
  listAllFarmers,
  listAllUsers,
  listAuditLog,
  listProducts,
  PRODUCT_CATEGORIES,
  setDealerSuspended,
  updateCentralProduct,
  type AdminDealer,
  type AdminFarmer,
  type AdminUser,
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

export type AdminTab =
  | 'basvurular'
  | 'kullanicilar'
  | 'bayiler'
  | 'ciftciler'
  | 'abonelik'
  | 'uye'
  | 'katalog'
  | 'sponsorlar'
  | 'kayitlar';
export const ADMIN_TABS: [AdminTab, string][] = [
  ['basvurular', tr.admin.tabs.applications],
  ['kullanicilar', tr.admin.tabs.users],
  ['bayiler', tr.admin.tabs.dealers],
  ['ciftciler', tr.admin.tabs.farmers],
  ['abonelik', tr.admin.tabs.subscriptions],
  ['uye', tr.admin.tabs.member],
  ['katalog', tr.admin.tabs.catalog],
  ['sponsorlar', tr.admin.tabs.sponsors],
  ['kayitlar', tr.admin.tabs.audit],
];

/** Yönetici paneli sekme içeriği. Yetki sunucuda (RLS); yönetici bayilerin çiftçi/plan verisini görmez. */
export function AdminPanel({ tab, id = '' }: { tab: AdminTab; id?: string }) {
  if (tab === 'kullanicilar') return <UsersAdmin />;
  if (tab === 'bayiler') return <DealersAdmin />;
  if (tab === 'ciftciler') return <FarmersAdmin dealerId={id} />;
  if (tab === 'abonelik') return <SubscriptionsAdmin dealerId={id} />;
  if (tab === 'uye') return <MemberSearch />;
  if (tab === 'katalog') return <CentralCatalog />;
  if (tab === 'sponsorlar') return <SponsorsAdmin />;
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
          trFold(
            [d.name, d.city, d.district, countryName(d.country), d.ownerName, d.ownerMemberNo]
              .filter(Boolean)
              .join(' '),
          ) ?? ''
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
          <span className="meta">
            {[d.phone, d.district, d.city, countryName(d.country)].filter(Boolean).join(' · ')}
          </span>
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
                <button type="button" className="big secondary cancel" onClick={() => setConfirmId(null)}>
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
// Kullanıcılar (hesap açan herkes; yalnız okuma — KARARLAR 81)
// ---------------------------------------------------------------------------

type UserFilter = 'all' | 'dealer' | 'farmer' | 'none';
const USER_FILTERS: UserFilter[] = ['all', 'dealer', 'farmer', 'none'];
const isDealerUser = (u: AdminUser) => u.ownerOf.length + u.employeeOf.length > 0;
const matchesUserFilter = (u: AdminUser, f: UserFilter) =>
  f === 'all' ||
  (f === 'dealer' && isDealerUser(u)) ||
  (f === 'farmer' && u.farmerOf.length > 0) ||
  (f === 'none' && !isDealerUser(u) && u.farmerOf.length === 0);

function UsersAdmin() {
  const t = tr.admin.users;
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');

  const load = useCallback(() => {
    listAllUsers(getSupabase())
      .then((list) => {
        setUsers(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    load();
    // Yeni hesap açılışı canlı yayında yok; sayfa açıkken dakikada bir yenilenir.
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [load]);
  useLive('yonetim-kullanicilar', [{ table: 'farmer_links' }, { table: 'dealers' }], load);

  const q = trFold(query.trim()) ?? '';
  const shown = (users ?? []).filter(
    (u) =>
      matchesUserFilter(u, filter) &&
      (!q ||
        (
          trFold(
            [u.fullName, u.email, u.memberNo, ...u.ownerOf, ...u.employeeOf, ...u.farmerOf]
              .filter(Boolean)
              .join(' '),
          ) ?? ''
        ).includes(q)),
  );

  return (
    <section className="plans" aria-label={t.title}>
      <h2>{t.title}</h2>
      <p className="meta">{t.hint}</p>
      <label className="field">
        {t.search}
        <input
          type="search"
          value={query}
          placeholder={t.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {USER_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? 'chip on' : 'chip'}
            onClick={() => setFilter(f)}
          >
            {t.filters[f]}
          </button>
        ))}
      </div>
      {failed ? (
        <div className="notice error" role="alert">
          {tr.admin.errors.network}
        </div>
      ) : null}
      {users === null && !failed ? <p>{tr.common.loading}</p> : null}
      {users ? (
        <p className="count" aria-live="polite">
          {t.count(shown.length)}
        </p>
      ) : null}
      {users && shown.length === 0 ? <p>{query.trim() ? t.noResult(query.trim()) : t.empty}</p> : null}
      {shown.map((u) => (
        <div key={u.userId} className="card stack">
          <span className="plan-top">
            <strong>{u.fullName || t.noName}</strong>
            <span className={u.pushEnabled ? 'status active' : 'status'}>
              {u.pushEnabled ? t.pushOn : t.pushOff}
            </span>
          </span>
          <span style={{ overflowWrap: 'anywhere' }}>{u.email ?? t.noEmail}</span>
          {u.isAdmin ? <span>{t.admin}</span> : null}
          {u.ownerOf.length ? <span>{t.owner(u.ownerOf.join(', '))}</span> : null}
          {u.employeeOf.length ? <span>{t.employee(u.employeeOf.join(', '))}</span> : null}
          {u.farmerOf.length ? <span>{t.farmer(u.farmerOf.join(', '))}</span> : null}
          {matchesUserFilter(u, 'none') ? <span>{t.none}</span> : null}
          <span className="meta">
            {u.memberNo ? `${u.memberNo} · ` : ''}
            {t.registered(when(u.createdAt))}
            {u.lastUsedAt ? ` · ${t.lastUsed(when(u.lastUsedAt))}` : ''}
          </span>
        </div>
      ))}
      {users && users.length >= ADMIN_USER_LIMIT ? <p className="meta">{t.tooMany}</p> : null}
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
      .then((list) => setProducts(list.filter((p) => !p.own && !p.sponsorId)))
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
        <button type="button" className="big secondary cancel" onClick={() => setDraft(null)}>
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
          <span className="meta">{tr.catalog.categories[p.category]}</span>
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

// ---------------------------------------------------------------------------
// Sponsorlu katalog (KARARLAR 71)
// ---------------------------------------------------------------------------

function SponsorsAdmin() {
  const t = tr.admin.sponsors;
  const [list, setList] = useState<AdminSponsor[] | null>(null);
  const [name, setName] = useState('');
  const [productName, setProductName] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    listSponsorsAdmin(getSupabase())
      .then(setList)
      .catch(() => setMsg({ kind: 'error', text: tr.admin.errors.network }));
  }, []);
  useEffect(load, [load]);
  useLive('yonetim-sponsor', [{ table: 'sponsors' }, { table: 'products' }], load);

  const run = async (p: Promise<{ ok: boolean; error?: string }>, ok: string) => {
    setBusy(true);
    setMsg(null);
    const r = await p;
    setBusy(false);
    if (!r.ok) {
      setMsg({
        kind: 'error',
        text: r.error === 'duplicate' ? t.duplicate : adminError(r.error ?? 'unknown'),
      });
      return false;
    }
    setMsg({ kind: 'info', text: ok });
    load();
    return true;
  };

  const addSponsor = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setMsg({ kind: 'error', text: t.nameRequired });
    if (await run(createSponsor(getSupabase(), name), t.added)) setName('');
  };

  return (
    <section className="plans" aria-label={t.title}>
      <h2>{t.title}</h2>
      <div className="notice info">{t.hint}</div>
      <Message msg={msg} />
      <form onSubmit={addSponsor} className="stack" noValidate>
        <label className="field">
          {t.name}
          <input value={name} placeholder={t.namePlaceholder} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="submit" className="big primary" disabled={busy}>
          {t.add}
        </button>
      </form>
      {list === null ? <p>{tr.common.loading}</p> : null}
      {list?.length === 0 ? <p>{t.empty}</p> : null}
      {list?.map((sp) => (
        <div key={sp.id} className="card stack">
          <span className="plan-top">
            <strong>{tr.catalog.sponsorProducts(sp.name)}</strong>
            <span className={sp.isActive ? 'status active' : 'status suspended'}>
              {sp.isActive ? t.on : t.off}
            </span>
          </span>
          <button
            type="button"
            className={sp.isActive ? 'big secondary cancel' : 'big primary'}
            disabled={busy}
            onClick={() =>
              void run(
                updateSponsor(getSupabase(), sp.id, { isActive: !sp.isActive }),
                sp.isActive ? t.turnedOff : t.turnedOn,
              )
            }
          >
            {sp.isActive ? t.turnOff : t.turnOn}
          </button>
          <div className="stack">
            <span className="meta">{t.countries}</span>
            <div className="chips">
              {sp.countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-label={t.removeCountry(countryName(c))}
                  disabled={busy || sp.countries.length === 1}
                  onClick={() =>
                    void run(
                      updateSponsor(getSupabase(), sp.id, { countries: sp.countries.filter((x) => x !== c) }),
                      t.countriesSaved,
                    )
                  }
                >
                  {countryName(c)}
                  {sp.countries.length > 1 ? ' ×' : ''}
                </button>
              ))}
            </div>
            <label className="field">
              <span className="sr-only">{t.addCountry}</span>
              <select
                value=""
                disabled={busy}
                onChange={(e) =>
                  void run(
                    updateSponsor(getSupabase(), sp.id, { countries: [...sp.countries, e.target.value] }),
                    t.countriesSaved,
                  )
                }
              >
                <option value="">{t.addCountry}</option>
                {countryList()
                  .filter((c) => !sp.countries.includes(c.code))
                  .map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <span className="meta">{t.countriesHint}</span>
          </div>
          <ul className="stack">
            {sp.products.length === 0 ? <li className="meta">{t.noProducts}</li> : null}
            {sp.products.map((p) => (
              <li key={p.id} className={p.isActive ? 'plan-top' : 'plan-top inactive'}>
                <span>{p.name}</span>
                <button
                  type="button"
                  className={p.isActive ? 'link cancel' : 'link'}
                  disabled={busy}
                  onClick={() =>
                    void run(
                      updateCentralProduct(getSupabase(), p.id, { isActive: !p.isActive }),
                      p.isActive ? tr.catalog.removed : tr.catalog.restored,
                    )
                  }
                >
                  {p.isActive ? tr.catalog.remove : tr.catalog.restore}
                </button>
              </li>
            ))}
          </ul>
          <form
            className="stack"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              const n = (productName[sp.id] ?? '').trim();
              if (!n) return setMsg({ kind: 'error', text: tr.catalog.validation.nameRequired });
              if (await run(createSponsorProduct(getSupabase(), sp.id, n), tr.catalog.saved))
                setProductName((m) => ({ ...m, [sp.id]: '' }));
            }}
          >
            <label className="field">
              {t.productName}
              <input
                value={productName[sp.id] ?? ''}
                placeholder={t.productPlaceholder}
                onChange={(e) => setProductName((m) => ({ ...m, [sp.id]: e.target.value }))}
              />
            </label>
            <button type="submit" className="big secondary" disabled={busy}>
              {t.addProduct}
            </button>
          </form>
        </div>
      ))}
    </section>
  );
}

export function auditText(e: Pick<AuditEntry, 'action' | 'targetTable' | 'details'>): string {
  const k = classifyAudit(e);
  const kinds = tr.admin.audit.kinds;
  if (k.kind === 'other') return kinds.other(k.action, k.table);
  if (k.kind === 'subscriptions_on' || k.kind === 'subscriptions_off') return kinds[k.kind];
  if (k.kind === 'subscription_added' || k.kind === 'subscription_removed') {
    const plan = k.plan in tr.subscription.kinds ? tr.subscription.kinds[k.plan as SubscriptionKind] : k.plan;
    const d = (v: string) => (isYmd(v) ? formatDateTr(v) : v || '—');
    return kinds[k.kind](plan, d(k.from), d(k.to));
  }
  return kinds[k.kind](k.name || '—');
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

// ---------------------------------------------------------------------------
// Abonelik (Faz 15, KARARLAR 47): kontrol anahtarı, bayi durumu, dönem ekle / sil
// ---------------------------------------------------------------------------

type SubFilter = 'all' | 'none' | 'soon' | 'active';

function SubscriptionsAdmin({ dealerId }: { dealerId: string }) {
  const t = tr.admin.subscriptions;
  const [dealers, setDealers] = useState<AdminDealer[] | null>(null);
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof adminSubscriptionOverview>> | null>(
    null,
  );
  const [filter, setFilter] = useState<SubFilter>('all');
  const [query, setQuery] = useState('');
  const q = trFold(useDebounced(query.trim()));
  const [msg, setMsg] = useState<Msg>(null);
  const [confirmOn, setConfirmOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(dealerId || null);

  const load = useCallback(() => {
    const supabase = getSupabase();
    Promise.all([listAllDealers(supabase), adminSubscriptionOverview(supabase)])
      .then(([d, o]) => {
        setDealers(d.filter((x) => x.status === 'active' || x.status === 'suspended'));
        setOverview(o);
      })
      .catch(() => setMsg({ kind: 'error', text: tr.admin.errors.network }));
  }, []);
  useEffect(load, [load]);
  useLive(
    'yonetim-abonelik',
    [{ table: 'dealers' }, { table: 'dealer_subscriptions' }, { table: 'app_settings' }],
    load,
  );

  const byDealer = new Map((overview?.rows ?? []).map((r) => [r.dealerId, r]));
  const today = overview?.today ?? '';
  const stateOf = (id: string): Exclude<SubFilter, 'all'> => {
    const r = byDealer.get(id);
    if (!r?.endsOn || !today) return 'none';
    return daysBetween(today, r.endsOn) < SUBSCRIPTION_WARN_DAYS ? 'soon' : 'active';
  };
  const withoutSub = (dealers ?? []).filter(
    (d) => d.status === 'active' && stateOf(d.dealerId) === 'none',
  ).length;

  const toggle = async (on: boolean) => {
    setBusy(true);
    setMsg(null);
    const r = await setSubscriptionsEnforced(getSupabase(), on);
    setBusy(false);
    setConfirmOn(false);
    if (!r.ok) return setMsg({ kind: 'error', text: adminError(r.error) });
    setMsg({ kind: 'info', text: on ? t.turnedOn : t.turnedOff });
    load();
  };

  const makeFree = async (d: AdminDealer) => {
    setBusy(true);
    setMsg(null);
    const r = await addSubscriptionPeriod(getSupabase(), {
      dealerId: d.dealerId,
      kind: 'free',
      startsOn: today,
      endsOn: subscriptionEndDate('free', today, UNLIMITED_FREE_DAYS),
      amountTry: null,
      note: '',
    });
    setBusy(false);
    if (!r.ok)
      return setMsg({ kind: 'error', text: r.error === 'invalid' ? t.invalid : adminError(r.error) });
    setMsg({ kind: 'info', text: t.saved(d.name) });
    load();
  };

  const shown = (dealers ?? []).filter(
    (d) =>
      (filter === 'all' || stateOf(d.dealerId) === filter) &&
      (!q ||
        (
          trFold(
            [d.name, d.city, d.district, countryName(d.country), d.ownerName].filter(Boolean).join(' '),
          ) ?? ''
        ).includes(q)),
  );
  const filters: SubFilter[] = ['all', 'none', 'soon', 'active'];

  return (
    <section className="plans" aria-label={t.title}>
      <h2>{t.title}</h2>
      <p className="meta">{t.hint}</p>
      {overview ? (
        <div className="card stack">
          <strong>{overview.enforced ? t.checkOn : t.checkOff}</strong>
          {overview.enforced ? (
            <button
              type="button"
              className="big secondary"
              disabled={busy}
              onClick={() => void toggle(false)}
            >
              {t.turnOff}
            </button>
          ) : confirmOn ? (
            <>
              <div className="notice error">{t.confirmOn(withoutSub)}</div>
              <div className="row">
                <button
                  type="button"
                  className="big danger"
                  disabled={busy}
                  onClick={() => void toggle(true)}
                >
                  {t.confirmYes}
                </button>
                <button type="button" className="big secondary cancel" onClick={() => setConfirmOn(false)}>
                  {t.confirmNo}
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="big primary" onClick={() => setConfirmOn(true)}>
              {t.turnOn}
            </button>
          )}
        </div>
      ) : null}
      <label className="field">
        {t.search}
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="chips">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? 'chip on' : 'chip'}
            onClick={() => setFilter(f)}
          >
            {t.filters[f]}
          </button>
        ))}
      </div>
      <Message msg={msg} />
      {dealers === null ? <p>{tr.common.loading}</p> : null}
      {dealers ? (
        <p className="count" aria-live="polite">
          {t.count(shown.length)}
        </p>
      ) : null}
      {dealers && dealers.length === 0 ? <p>{t.empty}</p> : null}
      {shown.map((d) => {
        const r = byDealer.get(d.dealerId);
        const st = stateOf(d.dealerId);
        return (
          <div key={d.dealerId} className="card stack">
            <span className="plan-top">
              <strong>{d.name}</strong>
              {d.status === 'suspended' ? (
                <span className="status suspended">{tr.admin.dealers.status.suspended}</span>
              ) : null}
            </span>
            <span className={st === 'none' ? 'meta warn' : 'meta'}>
              {r?.endsOn && isUnlimitedFree(r.kind, daysBetween(today, r.endsOn))
                ? t.unlimited
                : r?.endsOn && r.kind
                  ? t.active(
                      tr.subscription.kinds[r.kind],
                      formatDateTr(r.endsOn),
                      daysBetween(today, r.endsOn),
                    )
                  : r?.lastEndsOn
                    ? t.ended(formatDateTr(r.lastEndsOn))
                    : t.none}
            </span>
            {r?.nextStartsOn ? <span className="meta">{t.next(formatDateTr(r.nextStartsOn))}</span> : null}
            {openId === d.dealerId ? (
              <SubscriptionEditor
                dealer={d}
                today={today}
                currentEndsOn={r?.endsOn ?? null}
                onDone={(text) => {
                  setMsg({ kind: 'info', text });
                  load();
                }}
                onClose={() => setOpenId(null)}
              />
            ) : (
              <>
                {/* Ramazan (2026-12-15): tanıdıklarına tek dokunuşla ücretsiz tanımlasın. */}
                {st === 'none' && !r?.nextStartsOn && today ? (
                  <button
                    type="button"
                    className="big primary"
                    disabled={busy}
                    onClick={() => void makeFree(d)}
                  >
                    {t.makeFree}
                  </button>
                ) : null}
                <button type="button" className="big secondary" onClick={() => setOpenId(d.dealerId)}>
                  {t.manage}
                </button>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}

function SubscriptionEditor({
  dealer,
  today,
  currentEndsOn,
  onDone,
  onClose,
}: {
  dealer: AdminDealer;
  today: string;
  currentEndsOn: string | null;
  onDone: (text: string) => void;
  onClose: () => void;
}) {
  const t = tr.admin.subscriptions;
  const [kind, setKind] = useState<SubscriptionKind>('monthly');
  const [startsOn, setStartsOn] = useState(() => (today ? nextSubscriptionStart(currentEndsOn, today) : ''));
  const [freeDays, setFreeDays] = useState('30');
  const [amount, setAmount] = useState(String(MONTHLY_PRICE_TRY));
  const [note, setNote] = useState('');
  const [periods, setPeriods] = useState<SubscriptionPeriod[] | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const loadPeriods = useCallback(() => {
    listSubscriptionPeriods(getSupabase(), dealer.dealerId)
      .then(setPeriods)
      .catch(() => setPeriods([]));
  }, [dealer.dealerId]);
  useEffect(loadPeriods, [loadPeriods]);

  const days = Number.parseInt(freeDays, 10);
  const endsOn =
    isYmd(startsOn) && (kind !== 'free' || (days >= 1 && days <= 3650))
      ? subscriptionEndDate(kind, startsOn, days)
      : null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const amountTry = kind === 'free' || !amount.trim() ? null : parseNumberTr(amount);
    if (!endsOn || (amount.trim() && kind !== 'free' && (amountTry === null || amountTry < 0))) {
      return setMsg({ kind: 'error', text: t.invalid });
    }
    setBusy(true);
    const r = await addSubscriptionPeriod(getSupabase(), {
      dealerId: dealer.dealerId,
      kind,
      startsOn,
      endsOn,
      amountTry,
      note,
    });
    setBusy(false);
    if (!r.ok)
      return setMsg({ kind: 'error', text: r.error === 'invalid' ? t.invalid : adminError(r.error) });
    setAmount(kind === 'monthly' ? String(MONTHLY_PRICE_TRY) : '');
    setNote('');
    loadPeriods();
    onDone(t.saved(dealer.name));
  };

  const remove = async (id: string) => {
    setConfirmId(null);
    const r = await deleteSubscriptionPeriod(getSupabase(), id);
    if (!r.ok) return setMsg({ kind: 'error', text: adminError(r.error) });
    setMsg({ kind: 'info', text: t.removed });
    loadPeriods();
    onDone(t.removed);
  };

  return (
    <div className="stack">
      <form className="stack" onSubmit={(e) => void save(e)}>
        <fieldset className="chips" aria-label={t.kind}>
          {SUBSCRIPTION_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={kind === k ? 'chip on' : 'chip'}
              onClick={() => {
                setKind(k);
                // Aylık tutar hazır gelir (değiştirilebilir); yıllık fiyat henüz belirlenmedi.
                setAmount(k === 'monthly' ? String(MONTHLY_PRICE_TRY) : '');
              }}
            >
              {tr.subscription.kinds[k]}
            </button>
          ))}
        </fieldset>
        <label className="field">
          {t.startsOn}
          <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
        </label>
        {kind === 'free' ? (
          <>
            <fieldset className="chips" aria-label={t.freeDays}>
              {(
                [
                  ['month', 30],
                  ['year', 365],
                  ['unlimited', UNLIMITED_FREE_DAYS],
                ] as const
              ).map(([k, n]) => (
                <button
                  key={k}
                  type="button"
                  className={days === n ? 'chip on' : 'chip'}
                  onClick={() => setFreeDays(String(n))}
                >
                  {t.freeChoices[k]}
                </button>
              ))}
            </fieldset>
            <label className="field">
              {t.freeDays}
              <input inputMode="numeric" value={freeDays} onChange={(e) => setFreeDays(e.target.value)} />
            </label>
          </>
        ) : (
          <label className="field">
            {t.amount}
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
        )}
        <label className="field">
          {t.note}
          <input
            value={note}
            maxLength={500}
            placeholder={t.notePlaceholder}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {endsOn ? <strong>{t.endsOn(formatDateTr(endsOn))}</strong> : null}
        <Message msg={msg} />
        <button type="submit" className="big primary" disabled={busy || !endsOn}>
          {busy ? tr.common.loading : t.save}
        </button>
      </form>
      <h3>{t.history}</h3>
      {periods && periods.length === 0 ? <p className="meta">{t.noHistory}</p> : null}
      {(periods ?? []).map((p) => (
        <div key={p.id} className="stack history-row">
          <span>
            <strong>{tr.subscription.kinds[p.kind]}</strong>{' '}
            {tr.subscription.period(formatDateTr(p.startsOn), formatDateTr(p.endsOn))}
          </span>
          {p.amountTry !== null || p.note ? (
            <span className="meta">
              {[p.amountTry !== null ? formatTry(p.amountTry) : null, p.note].filter(Boolean).join(' · ')}
            </span>
          ) : null}
          {confirmId === p.id ? (
            <>
              <div className="notice error">{t.confirmRemove}</div>
              <div className="row">
                <button type="button" className="big danger" onClick={() => void remove(p.id)}>
                  {t.removeYes}
                </button>
                <button type="button" className="big secondary cancel" onClick={() => setConfirmId(null)}>
                  {t.confirmNo}
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="big secondary" onClick={() => setConfirmId(p.id)}>
              {t.remove}
            </button>
          )}
        </div>
      ))}
      <button type="button" className="big secondary" onClick={onClose}>
        {t.close}
      </button>
    </div>
  );
}
