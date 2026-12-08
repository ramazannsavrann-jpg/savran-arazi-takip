import { tr } from '@savran/i18n';
import {
  getMyDealerMemberships,
  getMyProfile,
  isPlatformAdmin,
  signOut,
  type DealerMembership,
  type MyProfile,
  type Session,
} from '@savran/supabase-client';
import { useEffect, useState } from 'react';
import { AuthScreens } from './Auth';
import { AdminApplications, DealerApplyForm } from './Dealer';
import { LinkLanding } from './LinkLanding';
import { DealerPlans } from './Plans';
import { getSupabase } from './supabase';
import './styles.css';

/**
 * arazi.aisaasavran.com — bayi girişi + (Faz 7) canlı Planlar listesi. Tanıtım sayfası ve tam bayi görünümü Faz 14'te.
 */
export function App() {
  if (window.location.pathname.replace(/\/+$/, '') === '/baglan') return <LinkLanding />;
  return <MainApp />;
}

function MainApp() {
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

  if (session === undefined) return null;
  if (!session) return <AuthScreens />;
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
      .then(([profile, memberships, admin]) => alive && setData({ profile, memberships, admin }))
      .catch(() => alive && setData({ profile: null, memberships: null, admin: false }));
    return () => {
      alive = false;
    };
  }, [userId, attempt]);

  const dealer = data?.memberships?.[0];
  const name = data?.profile?.fullName || session.user.email || '';
  const reload = () => setAttempt((n) => n + 1);

  let title: string = tr.dealerPending.title;
  if (data?.admin && !dealer) title = tr.admin.title;
  else if (dealer?.dealerStatus === 'pending') title = tr.dealerPending.reviewTitle;
  else if (dealer) title = dealer.dealerName;

  return (
    <main>
      <header className="band">
        <p className="band-label">{tr.appName}</p>
        <h1>{title}</h1>
      </header>
      <div className="wrap">
        {data === undefined ? <p>{tr.common.loading}</p> : null}
        {data?.admin ? <AdminApplications /> : null}
        {data && !data.admin && !dealer ? (
          <>
            {data.profile ? (
              <div className="notice info">{tr.dealerPending.employeeHint(data.profile.memberNo)}</div>
            ) : null}
            <DealerApplyForm onApplied={reload} />
          </>
        ) : null}
        {dealer?.dealerStatus === 'pending' ? (
          <>
            <div className="notice info">{tr.dealerPending.reviewBody(dealer.dealerName)}</div>
            <button type="button" className="big primary" onClick={reload}>
              {tr.dealerPending.retry}
            </button>
          </>
        ) : null}
        {dealer && dealer.dealerStatus !== 'pending' && dealer.dealerStatus !== 'rejected' ? (
          <DealerPlans dealerId={dealer.dealerId} />
        ) : null}
        <div className="card">
          {tr.auth.signedInAs(name)}
          {data?.profile ? <div className="meta">{tr.auth.memberNo(data.profile.memberNo)}</div> : null}
        </div>
        <button type="button" className="big secondary" onClick={() => signOut(getSupabase())}>
          {tr.auth.signOut}
        </button>
      </div>
    </main>
  );
}
