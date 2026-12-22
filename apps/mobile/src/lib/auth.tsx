import { lang } from '@savran/i18n';
import type { AppRole } from '@savran/shared';
import {
  getMyProfile,
  saveUserLang,
  type DealerMembership,
  type MyProfile,
  type Session,
} from '@savran/supabase-client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { dealerMemberships } from './memberships';
import { clearRole, loadEmployeeEntry, loadRole, saveEmployeeEntry, saveRole } from './role-storage';
import { getSupabase } from './supabase';
import { onRetryConnection, RETRY_MS } from './retry';

type AuthState = {
  /** undefined: henüz yükleniyor */
  session: Session | null | undefined;
  role: AppRole | null | undefined;
  /** İlk ekranda "Bayi/zirai danışman çalışanıyım" seçildi (rol: dealer). */
  employee: boolean;
  profile: MyProfile | null;
  chooseRole: (role: AppRole, employee?: boolean) => Promise<void>;
  forgetRole: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/** Oturum + cihazda hatırlanan rol. Yetki sunucuda (RLS); bu yalnız arayüzü yönetir. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [role, setRole] = useState<AppRole | null | undefined>(undefined);
  const [employee, setEmployee] = useState(false);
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
    Promise.all([loadRole(), loadEmployeeEntry()])
      .then(([r, e]) => {
        setEmployee(e);
        setRole(r);
      })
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
  // Dil değişince bu bileşen baştan kurulur (LanguageProvider), yani yeni dil de buradan yazılır.
  useEffect(() => {
    if (session) void saveUserLang(getSupabase(), session, lang());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- oturum her yenilendiğinde değil, kullanıcı değişince
  }, [userId]);
  const profile = userId && loadedProfile?.userId === userId ? loadedProfile.profile : null;

  const chooseRole = useCallback(async (r: AppRole, asEmployee = false) => {
    await saveRole(r);
    await saveEmployeeEntry(asEmployee);
    setEmployee(asEmployee);
    setRole(r);
  }, []);
  const forgetRole = useCallback(async () => {
    await clearRole();
    setEmployee(false);
    setRole(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, role, employee, profile, chooseRole, forgetRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return ctx;
}

/**
 * Daha önce yüklenmiş onaylı üyelik: yeni açılan ekran "yükleniyor"da beklemeden bilgisini hemen ister.
 * Onay bekleyen / üyeliksiz durumda kullanılmaz; o ekranlar her zaman sunucudan gelen cevabı bekler.
 */
function knownActive(userId: string | undefined): DealerMembership[] | undefined {
  const known = userId ? dealerMemberships.peek(userId) : undefined;
  return known?.[0]?.dealerStatus === 'active' ? known : undefined;
}

/** Bayi rolü: kullanıcının aktif bayi üyelikleri (undefined: yükleniyor ya da internet yok — failed). */
export function useDealerMemberships(userId: string | undefined) {
  const [loaded, setLoaded] = useState<{
    key: string;
    value: DealerMembership[] | undefined;
    failed?: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState({ n: 0, fresh: false });
  const key = `${userId}:${attempt.n}`;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    // İlk açılışta süren istek paylaşılır; yeniden yüklemede (bilgi değişti) her zaman yeni istek gider.
    dealerMemberships
      .load(userId, { fresh: attempt.fresh })
      .then((value) => alive && setLoaded({ key, value }))
      .catch(() => {
        if (!alive) return;
        // İnternet hatası "bayisi yok" sayılmaz (kayıtlı bayiye kayıt formu çıkıyordu; 2026-12-22): bilinen son bilgi
        // korunur, yoksa ekranlar yükleniyor'da bekler; ConnectionGate uyarıyı ve "Tekrar dene"yi gösterir.
        setLoaded((prev) =>
          prev?.value !== undefined && prev.key.startsWith(`${userId}:`)
            ? { key, value: prev.value }
            : { key, value: knownActive(userId), failed: true },
        );
      });
    return () => {
      alive = false;
    };
  }, [userId, key, attempt]);
  const failed = loaded?.key === key && loaded.value === undefined && loaded.failed === true;
  useEffect(() => {
    if (!failed) return;
    // Yeniden denemede bütün ekranlar aynı isteği paylaşır (fresh değil).
    const again = () => setAttempt((a) => ({ n: a.n + 1, fresh: false }));
    const timer = setTimeout(again, RETRY_MS);
    const off = onRetryConnection(again);
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [failed]);
  // Yeniden yüklenirken (reload) aynı kullanıcının son bilgisi korunur: "yükleniyor"a (undefined) düşerse
  // ekran boşalıyor, bayi kimliği kaybolduğu için canlı dinleme kapanıp yeniden açılıyor ve her açılış yeni
  // bir yeniden yükleme başlatıyordu (başvurudan sonra sonsuz döngü, boş ekran — Ramazan'ın telefonunda bulundu).
  const memberships =
    loaded?.key === key
      ? loaded.value
      : loaded && loaded.key.startsWith(`${userId}:`)
        ? loaded.value
        : knownActive(userId);
  const reload = useCallback(() => setAttempt((a) => ({ n: a.n + 1, fresh: true })), []);
  return { memberships, reload, failed };
}

/** Bayi rolündeki kullanıcının (tek) aktif bayi üyeliği. undefined: yükleniyor / internet yok, null: bayisi yok. */
export function useMyDealer() {
  const { session } = useAuth();
  const { memberships, reload } = useDealerMemberships(session?.user.id);
  const membership = memberships === undefined ? undefined : (memberships?.[0] ?? null);
  return { session, membership, reload };
}
