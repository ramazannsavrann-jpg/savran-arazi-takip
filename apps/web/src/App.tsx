import { areaUnit, lang, tr, type Lang } from '@savran/i18n';
import { AREA_UNITS, HOME_COUNTRY, managesDealer, type AreaUnit } from '@savran/shared';
import {
  getMyDealerMemberships,
  getMyProfile,
  isPlatformAdmin,
  signOut,
  type DealerMembership,
  type MyProfile,
  type Session,
} from '@savran/supabase-client';
import { useCallback, useEffect, useState } from 'react';
import { AuthScreens } from './Auth';
import { Landing } from './Landing';
import { landingLang, returningFromLogin, startsWithLanding } from './landing-route';
import { ADMIN_TABS, AdminPanel, type AdminTab } from './Admin';
import { DealerApplyForm, InvitationCards, LeaveDealer } from './Dealer';
import { FarmerDetail, FarmerList, FieldDetail, VisitsPage } from './Farmers';
import { applyCountryUnit, changeAreaUnit, changeLanguage } from './language';
import { LinkLanding } from './LinkLanding';
import { useLive } from './live';
import { MapPage } from './MapPage';
import { FertilizerMixPage } from './FertilizerMix';
import { PesticidesPage } from './Pesticides';
import { DeleteAccountPage, LegalFooter } from './DeleteAccount';
import { ReportsPage } from './Reports';
import { DealerPlans, WebPlanDetail } from './Plans';
import { href, useHashPath } from './route';
import { getSupabase } from './supabase';
import './styles.css';
import './landing.css';

/**
 * arazi.aisaasavran.com — tanıtım sayfası (oturum yokken "/", "/en/" …); giriş "#/giris", kayıt "#/hesap-ac"; bayi web görünümü (Faz 14: Planlar · Çiftçiler · Ziyaret · Harita ·
 * İptal Edilenler; salt okunur, canlı) ve yönetici paneli.
 */
type Offer = { l: Lang; text: string };

export function App({ offer }: { offer?: Offer }) {
  if (window.location.pathname.replace(/\/+$/, '') === '/baglan') return <LinkLanding />;
  return <MainApp offer={offer} />;
}

function MainApp({ offer }: { offer?: Offer }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const deleting = window.location.pathname.replace(/\/+$/, '') === '/hesap-sil';
  const [signIn, setSignIn] = useState(false);

  const [first] = useHashPath();
  const [startedOnLanding] = useState(startsWithLanding);
  // Google girişi yarıda kaldıysa tanıtım değil giriş formu açılır.
  const [returning] = useState(returningFromLogin);
  const page = first || returning ? null : landingLang();
  const landing = page ? <Landing l={page} offer={offer} /> : null;

  if (session === undefined) return startedOnLanding ? landing : null;
  if (deleting && (session || !signIn))
    return (
      <DeleteAccountPage
        signedIn={!!session}
        onSignIn={() => setSignIn(true)}
        onDeleted={() => setSignIn(false)}
      />
    );
  if (!session)
    return deleting || !landing ? (
      <AuthScreens key={first ?? ''} start={first === 'hesap-ac' ? 'signUp' : 'signIn'} />
    ) : (
      landing
    );
  return <Home session={session} />;
}

type HomeData = { profile: MyProfile | null; memberships: DealerMembership[] | null; admin: boolean };

function Home({ session }: { session: Session }) {
  const [data, setData] = useState<HomeData | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  const userId = session.user.id;

  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    Promise.all([
      getMyProfile(supabase, userId),
      getMyDealerMemberships(supabase, userId).catch(() => null),
      isPlatformAdmin(supabase, userId).catch(() => false),
    ])
      .then(([profile, memberships, admin]) => {
        if (!alive) return;
        applyCountryUnit(memberships?.[0]?.country ?? HOME_COUNTRY);
        setData({ profile, memberships, admin });
      })
      .catch(() => alive && setData({ profile: null, memberships: null, admin: false }));
    return () => {
      alive = false;
    };
  }, [userId, attempt]);

  const dealer = data?.memberships?.[0];
  const name = data?.profile?.fullName || session.user.email || '';
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  // Başvuru onaylanınca / çalışan olarak eklenince bayi sekmeleri kendiliğinden gelir. Yönetici kendi başvurusunu
  // onayladığında sayfa eski bilgide kalıyordu ve yalnız yönetici paneli görünüyordu (Ramazan'ın denemesinde bulundu).
  // Yenilerken eski bilgi korunur (data sıfırlanmaz), bu yüzden döngü oluşmaz.
  useLive(
    `web-uyelik-${userId}`,
    [{ table: 'dealer_members', filter: `user_id=eq.${userId}` }, { table: 'dealers' }],
    reload,
  );

  const dealerView = !!dealer && dealer.dealerStatus !== 'pending' && dealer.dealerStatus !== 'rejected';
  const admin = !!data?.admin;
  // Yönetici paneli Türkçe; katalogdaki gübre adları da kaydederken Türkçe kalmalı.
  useEffect(() => {
    if (admin && lang() !== 'tr') changeLanguage('tr');
  }, [admin]);
  const path = useHashPath();

  let title: string = tr.dealerPending.title;
  if (admin && !dealerView) title = tr.admin.panelTitle;
  else if (dealer?.dealerStatus === 'pending') title = tr.dealerPending.reviewTitle;
  else if (dealer) title = dealer.dealerName;

  const tabs: [string, string][] = [];
  if (dealerView)
    tabs.push(
      ['planlar', tr.web.tabs.plans],
      ['ciftciler', tr.web.tabs.farmers],
      ['ziyaret', tr.web.tabs.visits],
      ['harita', tr.web.tabs.map],
      ['raporlar', tr.web.tabs.reports],
      ['iptal', tr.web.tabs.cancelled],
      // İlaç Bilgisi yalnız Türkiye'deki bayilerde (KARARLAR 84).
      ...(dealer.country === HOME_COUNTRY ? ([['ilac', tr.web.tabs.pesticides]] as [string, string][]) : []),
      ['karisim', tr.web.tabs.fertMix],
    );
  if (admin) for (const [t, label] of ADMIN_TABS) tabs.push([`yonetim/${t}`, label]);
  const fallback = tabs[0]?.[0] ?? '';
  const [p0 = '', p1 = ''] = path;
  const known = tabs.some(([t]) => t.split('/')[0] === p0) || (dealerView && p0 === 'araziler');
  const section = known ? p0 : (fallback.split('/')[0] ?? '');
  const adminTab: AdminTab =
    section === 'yonetim' && known && ADMIN_TABS.some(([t]) => t === p1) ? (p1 as AdminTab) : 'basvurular';
  const activeTab = section === 'yonetim' ? `yonetim/${adminTab}` : section;

  return (
    <main>
      <header className="band">
        <p className="band-label brand">
          <img src="/logo.png" alt="" width={28} height={28} />
          {tr.appName}
        </p>
        <h1>{title}</h1>
      </header>
      {tabs.length > 1 ? (
        <nav className="tabs" aria-label={title}>
          {tabs.map(([t, label]) => (
            <a
              key={t}
              href={href(...t.split('/'))}
              className={activeTab === t || (t === 'ciftciler' && section === 'araziler') ? 'tab on' : 'tab'}
              aria-current={activeTab === t ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
      ) : null}
      <div className={tabs.length > 0 ? 'wrap wide' : 'wrap'}>
        {data === undefined ? <p>{tr.common.loading}</p> : null}
        {data && !admin && !dealer ? (
          <>
            <InvitationCards userId={userId} onAccepted={reload} />
            <DealerApplyForm onApplied={reload} memberNo={data.profile?.memberNo} />
          </>
        ) : null}
        {dealer?.dealerStatus === 'pending' && !admin ? (
          <>
            <div className="notice info">{tr.dealerPending.reviewBody(dealer.dealerName)}</div>
            <button type="button" className="big primary" onClick={reload}>
              {tr.dealerPending.retry}
            </button>
          </>
        ) : null}
        {dealerView && dealer.dealerStatus === 'suspended' && section !== 'yonetim' ? (
          <div className="notice error">{tr.web.suspended}</div>
        ) : null}
        {dealerView && section !== 'yonetim' ? (
          <DealerSection
            dealerId={dealer.dealerId}
            dealerName={dealer.dealerName}
            owner={managesDealer(dealer.role)}
            section={section}
            id={known ? p1 : ''}
          />
        ) : null}
        {admin && section === 'yonetim' ? (
          <AdminPanel tab={adminTab} id={section === 'yonetim' ? (path[2] ?? '') : ''} />
        ) : null}
        <div className="card">
          {tr.auth.signedInAs(name)}
          {data?.profile ? <div className="meta">{tr.auth.memberNo(data.profile.memberNo)}</div> : null}
        </div>
        {dealer && dealer.role !== 'owner' && dealerView ? (
          <LeaveDealer dealerName={dealer.dealerName} onLeft={reload} />
        ) : null}
        <button type="button" className="big secondary" onClick={() => signOut(getSupabase())}>
          {tr.auth.signOut}
        </button>
        {dealer && dealer.country !== HOME_COUNTRY ? (
          <label className="unit-choice">
            {tr.areaUnit.title}{' '}
            <select value={areaUnit()} onChange={(e) => changeAreaUnit(e.target.value as AreaUnit)}>
              {AREA_UNITS.map((u) => (
                <option key={u} value={u}>
                  {tr.areaUnit.names[u]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <LegalFooter />
      </div>
    </main>
  );
}

/** Bayi web görünümü: adres (#/…) hangi ekranın açılacağını belirler; sayfa yenilenince aynı ekran gelir. */
function DealerSection({
  dealerId,
  dealerName,
  owner,
  section,
  id,
}: {
  dealerId: string;
  dealerName: string;
  owner: boolean;
  section: string;
  id: string;
}) {
  if (section === 'ciftciler')
    return id ? <FarmerDetail dealerId={dealerId} farmerId={id} /> : <FarmerList dealerId={dealerId} />;
  if (section === 'araziler' && id) return <FieldDetail dealerId={dealerId} fieldId={id} />;
  if (section === 'ziyaret') return <VisitsPage dealerId={dealerId} />;
  if (section === 'harita') return <MapPage dealerId={dealerId} owner={owner} />;
  if (section === 'raporlar') return <ReportsPage dealerId={dealerId} dealerName={dealerName} />;
  if (section === 'ilac') return <PesticidesPage />;
  if (section === 'karisim') return <FertilizerMixPage />;
  if (section === 'iptal')
    return id ? <WebPlanDetail planId={id} /> : <DealerPlans dealerId={dealerId} cancelled />;
  if (section === 'planlar' && id) return <WebPlanDetail planId={id} />;
  return (
    <>
      <div className="notice info">{tr.web.readOnly}</div>
      <DealerPlans dealerId={dealerId} />
    </>
  );
}
