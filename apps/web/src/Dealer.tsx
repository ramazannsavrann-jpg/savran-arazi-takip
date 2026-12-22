import { countryList, countryName, tr } from '@savran/i18n';
import { HOME_COUNTRY, isValidPhone, regionOfLocale } from '@savran/shared';
import {
  applyForDealer,
  leaveDealer,
  listPendingApplications,
  reviewDealerApplication,
  type DealerApplication,
  type DealerKind,
  listMyInvitations,
  respondInvitation,
  type MyInvitation,
} from '@savran/supabase-client';
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { useLive } from './live';
import { getSupabase } from './supabase';

type ErrorKey = keyof typeof tr.dealer.errors;
const dealerErrorText = (k: string) =>
  k in tr.dealer.errors ? tr.dealer.errors[k as ErrorKey] : tr.dealer.errors.unknown;

function Input(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      {props.label}
      <input
        id={id}
        type={props.type ?? 'text'}
        value={props.value}
        placeholder={props.placeholder}
        aria-invalid={props.error ? true : undefined}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.error ? (
        <span className="field-error" role="alert">
          {props.error}
        </span>
      ) : null}
    </label>
  );
}

/**
 * Bayiye bağlı olmayan kullanıcı: başvuru formu. Seçim: Bayi · Zirai danışman · Bayide çalışanım
 * (ISTEKLER 30: çalışan bayi açmaz, üye numarasını görüp bayi sahibine verir).
 */
export function DealerApplyForm({ onApplied, memberNo }: { onApplied: () => void; memberNo?: string }) {
  const [kind, setKind] = useState<DealerKind | 'employee'>('dealer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(() => regionOfLocale(navigator.language) ?? HOME_COUNTRY);
  const abroad = country !== HOME_COUNTRY;
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [errs, setErrs] = useState<{ name?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = {
      name: name.trim().length >= 2 ? undefined : tr.dealer.validation.nameRequired,
      phone: isValidPhone(phone, country)
        ? undefined
        : abroad
          ? tr.dealer.validation.phoneInvalidAbroad
          : tr.dealer.validation.phoneInvalid,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.phone || kind === 'employee') return;
    setBusy(true);
    const r = await applyForDealer(getSupabase(), { name, phone, city, district, kind, country });
    setBusy(false);
    if (!r.ok) return setError(dealerErrorText(r.error));
    onApplied();
  };

  return (
    <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
      <h2 style={{ margin: 0, fontSize: 22 }}>{tr.dealerPending.applyTitle}</h2>
      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : null}
      <div role="radiogroup" aria-label={tr.dealer.kindQuestion}>
        <strong>{tr.dealer.kindQuestion}</strong>
        <div className="chips">
          {(['dealer', 'consultant', 'employee'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              className={kind === k ? 'chip on' : 'chip'}
              onClick={() => setKind(k)}
            >
              {k === 'employee' ? tr.dealerPending.employeeKind : tr.dealer.kinds[k]}
            </button>
          ))}
        </div>
      </div>
      {kind === 'employee' ? (
        <div className="notice info" style={{ textAlign: 'center' }}>
          <div>{tr.dealerPending.employeeTitle}</div>
          <p className="link-code" aria-label={`${tr.dealerPending.employeeTitle}: ${memberNo ?? ''}`}>
            {memberNo ?? '…'}
          </p>
          <p>
            <strong>{tr.dealerPending.employeeGive}</strong>
          </p>
          <p>{tr.dealerPending.employeeNext}</p>
          <p className="meta">{tr.dealerPending.employeeNoBayi}</p>
        </div>
      ) : (
        <>
          {memberNo ? <div className="notice info">{tr.dealerPending.employeeHint(memberNo)}</div> : null}
          <Input
            label={kind === 'consultant' ? tr.dealer.consultantName : tr.dealer.name}
            value={name}
            onChange={setName}
            error={errs.name}
          />
          <label className="field">
            {tr.dealer.country}
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              {countryList().map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <Input
            label={kind === 'consultant' ? tr.dealer.consultantPhone : tr.dealer.phone}
            type="tel"
            value={phone}
            onChange={setPhone}
            error={errs.phone}
            placeholder={abroad ? tr.dealer.phonePlaceholderAbroad : tr.dealer.phonePlaceholder}
          />
          <Input label={abroad ? tr.dealer.cityAbroad : tr.dealer.city} value={city} onChange={setCity} />
          <Input
            label={abroad ? tr.dealer.districtAbroad : tr.dealer.district}
            value={district}
            onChange={setDistrict}
          />
          <button type="submit" className="big primary" disabled={busy}>
            {busy ? tr.common.loading : tr.dealer.apply}
          </button>
        </>
      )}
    </form>
  );
}

/** Sistem yöneticisi: bekleyen bayi başvuruları; Onayla / Reddet. Yeni başvuru canlı düşer. */
export function AdminApplications() {
  const [apps, setApps] = useState<DealerApplication[] | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    listPendingApplications(getSupabase())
      .then(setApps)
      .catch(() => setMessage({ kind: 'error', text: tr.dealer.errors.network }));
  }, []);

  useEffect(() => {
    load();
    const supabase = getSupabase();
    const channel = supabase
      .channel('bayi-basvurulari')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dealers' }, load)
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const review = async (a: DealerApplication, approve: boolean) => {
    setBusyId(a.dealerId);
    setMessage(null);
    const r = await reviewDealerApplication(getSupabase(), a.dealerId, approve);
    setBusyId(null);
    if (!r.ok) return setMessage({ kind: 'error', text: dealerErrorText(r.error) });
    setMessage({ kind: 'info', text: approve ? tr.admin.approved(a.name) : tr.admin.rejected(a.name) });
    load();
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-label={tr.admin.title}>
      <h2 style={{ margin: 0, fontSize: 24 }}>{tr.admin.title}</h2>
      {message ? (
        <div className={`notice ${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>
          {message.text}
        </div>
      ) : null}
      {apps === null ? <p>{tr.common.loading}</p> : null}
      {apps?.length === 0 ? <div className="notice info">{tr.admin.empty}</div> : null}
      {apps?.map((a) => (
        <div key={a.dealerId} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ fontSize: 20 }}>{a.name}</strong>
          <div className="meta">
            {[a.phone, a.district, a.city, countryName(a.country)].filter(Boolean).join(' · ')}
            {' · '}
            {new Date(a.createdAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
          </div>
          <div className="meta">{tr.admin.applicant(a.applicantName ?? '—', a.applicantMemberNo ?? '—')}</div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              type="button"
              className="big primary"
              style={{ flex: 1 }}
              disabled={busyId === a.dealerId}
              onClick={() => review(a, true)}
            >
              {tr.admin.approve}
            </button>
            <button
              type="button"
              className="big secondary"
              style={{ flex: 1 }}
              disabled={busyId === a.dealerId}
              onClick={() => review(a, false)}
            >
              {tr.admin.reject}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

/** Çalışan daveti (KARARLAR 73): "X sizi çalışan olarak eklemek istiyor" → Onayla / Reddet. Davet yoksa boş. */
export function InvitationCards({ userId, onAccepted }: { userId: string; onAccepted: () => void }) {
  const [items, setItems] = useState<MyInvitation[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const load = useCallback(() => {
    listMyInvitations(getSupabase()).then(setItems);
  }, []);
  useEffect(load, [load]);
  useLive(`web-davet-${userId}`, [{ table: 'dealer_invitations', filter: `user_id=eq.${userId}` }], load);
  const respond = async (inv: MyInvitation, accept: boolean) => {
    setBusy(inv.id);
    setMessage(null);
    const r = await respondInvitation(getSupabase(), inv.id, accept);
    setBusy(null);
    load();
    if (!r.ok) return setMessage({ kind: 'error', text: dealerErrorText(r.error) });
    setMessage({ kind: 'info', text: accept ? tr.invite.accepted(inv.dealerName) : tr.invite.rejected });
    if (accept) onAccepted();
  };
  if (items.length === 0 && !message) return null;
  return (
    <>
      {message ? <div className={`notice ${message.kind}`}>{message.text}</div> : null}
      {items.map((inv) => (
        <div key={inv.id} className="card" style={{ borderLeft: '5px solid #1769D2' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 21 }}>{tr.invite.title(inv.dealerName)}</h2>
          <p className="meta" style={{ margin: '0 0 12px' }}>
            {tr.invite.body}
          </p>
          <button
            type="button"
            className="big primary"
            disabled={busy === inv.id}
            onClick={() => respond(inv, true)}
          >
            {tr.invite.accept}
          </button>
          <button
            type="button"
            className="big secondary cancel"
            disabled={busy === inv.id}
            onClick={() => respond(inv, false)}
          >
            {tr.invite.reject}
          </button>
        </div>
      ))}
    </>
  );
}

/**
 * Çalışan için "Bayiden ayrıl" (ISTEKLER 34; mobildeki AccountPanel ile aynı, KARARLAR 73): onay sorulur; sahipte
 * görünmez (sunucu da engeller).
 */
export function LeaveDealer({ dealerName, onLeft }: { dealerName: string; onLeft: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const leave = async () => {
    setBusy(true);
    setError(null);
    const r = await leaveDealer(getSupabase());
    setBusy(false);
    if (!r.ok) return setError(dealerErrorText(r.error));
    setConfirm(false);
    onLeft();
  };
  return (
    <>
      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : null}
      {confirm ? (
        <>
          <div className="notice error">{tr.dealer.leaveConfirm(dealerName)}</div>
          <button type="button" className="big primary" disabled={busy} onClick={leave}>
            {busy ? tr.common.loading : tr.dealer.leaveYes}
          </button>
          <button
            type="button"
            className="big secondary cancel"
            disabled={busy}
            onClick={() => setConfirm(false)}
          >
            {tr.dealer.cancel}
          </button>
        </>
      ) : (
        <button type="button" className="big secondary cancel" onClick={() => setConfirm(true)}>
          {tr.dealer.leave}
        </button>
      )}
    </>
  );
}
