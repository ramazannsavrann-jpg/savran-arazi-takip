import { tr } from '@savran/i18n';
import {
  getMyDealerMemberships,
  getMyProfile,
  signOut,
  type DealerMembership,
  type MyProfile,
  type Session,
} from '@savran/supabase-client';
import { useEffect, useState } from 'react';
import { AuthScreens } from './Auth';
import { getSupabase } from './supabase';
import './styles.css';

/**
 * arazi.aisaasavran.com — Faz 2: bayi girişi. Tanıtım sayfası ve bayi görünümü Faz 14'te.
 */
export function App() {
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

type HomeData = { profile: MyProfile | null; memberships: DealerMembership[] | null };

function Home({ session }: { session: Session }) {
  const [data, setData] = useState<HomeData | undefined>(undefined);
  const userId = session.user.id;

  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    Promise.all([getMyProfile(supabase, userId), getMyDealerMemberships(supabase, userId).catch(() => null)])
      .then(([profile, memberships]) => alive && setData({ profile, memberships }))
      .catch(() => alive && setData({ profile: null, memberships: null }));
    return () => {
      alive = false;
    };
  }, [userId]);

  const dealer = data?.memberships?.[0];
  const name = data?.profile?.fullName || session.user.email || '';

  return (
    <main>
      <header className="band">
        <p className="band-label">{tr.appName}</p>
        <h1>{dealer ? dealer.dealerName : tr.dealerPending.title}</h1>
      </header>
      <div className="wrap">
        {data === undefined ? (
          <p>{tr.common.loading}</p>
        ) : dealer ? (
          <div className="notice info">{tr.common.comingSoon}</div>
        ) : (
          <div className="notice info">{tr.dealerPending.body}</div>
        )}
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
