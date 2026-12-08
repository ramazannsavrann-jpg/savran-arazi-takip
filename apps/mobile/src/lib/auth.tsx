import type { AppRole } from '@savran/shared';
import {
  getMyDealerMemberships,
  getMyProfile,
  type DealerMembership,
  type MyProfile,
  type Session,
} from '@savran/supabase-client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { loadRole, saveRole, clearRole } from './role-storage';
import { getSupabase } from './supabase';

type AuthState = {
  /** undefined: henüz yükleniyor */
  session: Session | null | undefined;
  role: AppRole | null | undefined;
  profile: MyProfile | null;
  chooseRole: (role: AppRole) => Promise<void>;
  forgetRole: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/** Oturum + cihazda hatırlanan rol. Yetki sunucuda (RLS); bu yalnız arayüzü yönetir. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [role, setRole] = useState<AppRole | null | undefined>(undefined);
  // Profil, hangi kullanıcıya ait olduğuyla birlikte tutulur; kullanıcı değişince eski profil gösterilmez.
  const [loadedProfile, setLoadedProfile] = useState<{ userId: string; profile: MyProfile | null } | null>(
    null,
  );

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    // Uygulama ön plandayken oturum yenilenir; arka planda durur (Supabase önerisi).
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    loadRole()
      .then(setRole)
      .catch(() => setRole(null));
    return () => {
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    getMyProfile(getSupabase(), userId)
      .then((profile) => alive && setLoadedProfile({ userId, profile }))
      .catch(() => alive && setLoadedProfile({ userId, profile: null }));
    return () => {
      alive = false;
    };
  }, [userId]);
  const profile = userId && loadedProfile?.userId === userId ? loadedProfile.profile : null;

  const chooseRole = useCallback(async (r: AppRole) => {
    await saveRole(r);
    setRole(r);
  }, []);
  const forgetRole = useCallback(async () => {
    await clearRole();
    setRole(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, role, profile, chooseRole, forgetRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return ctx;
}

/** Bayi rolü: kullanıcının aktif bayi üyelikleri (undefined: yükleniyor, null: hata). */
export function useDealerMemberships(userId: string | undefined) {
  const [loaded, setLoaded] = useState<{ key: string; value: DealerMembership[] | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${userId}:${attempt}`;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    getMyDealerMemberships(getSupabase(), userId)
      .then((value) => alive && setLoaded({ key, value }))
      .catch(() => alive && setLoaded({ key, value: null }));
    return () => {
      alive = false;
    };
  }, [userId, key]);
  // Yeniden yüklenirken (reload) aynı kullanıcının son bilgisi korunur: "yükleniyor"a (undefined) düşerse
  // ekran boşalıyor, bayi kimliği kaybolduğu için canlı dinleme kapanıp yeniden açılıyor ve her açılış yeni
  // bir yeniden yükleme başlatıyordu (başvurudan sonra sonsuz döngü, boş ekran — Ramazan'ın telefonunda bulundu).
  const memberships =
    loaded?.key === key
      ? loaded.value
      : loaded && loaded.key.startsWith(`${userId}:`)
        ? loaded.value
        : undefined;
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { memberships, reload };
}

/** Bayi rolündeki kullanıcının (tek) aktif bayi üyeliği. undefined: yükleniyor, null: yok/hata. */
export function useMyDealer() {
  const { session } = useAuth();
  const { memberships, reload } = useDealerMemberships(session?.user.id);
  const membership = memberships === undefined ? undefined : (memberships?.[0] ?? null);
  return { session, membership, reload };
}
