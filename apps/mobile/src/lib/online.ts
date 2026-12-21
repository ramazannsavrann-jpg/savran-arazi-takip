import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * İnternet var mı (Satışlarım: yalnız çevrimiçi kayıt, ISTEKLER 32). Yeni yerel modül eklememek için
 * (mağaza güncellemesi gerekmesin) sunucunun sağlık adresine küçük bir istek atılır; 6 sn'de cevap yoksa çevrimdışı.
 * Ekran açıkken 15 sn'de bir ve uygulamaya her dönüşte tekrar bakılır. Web'de tarayıcının çevrimiçi bilgisi de dinlenir.
 * İlk ölçüm gelene kadar "var" sayılır (düğme boş yere kapalı görünmesin); kayıt sırasında hata olursa ayrıca söylenir.
 */
const URL_ = `${process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''}/auth/v1/health`;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export async function checkOnline(timeoutMs = 6000): Promise<boolean> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // Herhangi bir HTTP cevabı (401 dahil) bağlantı var demektir.
    await fetch(URL_, { headers: { apikey: KEY }, signal: ctrl.signal, cache: 'no-store' });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    let alive = true;
    const run = () => void checkOnline().then((v) => alive && setOnline(v));
    run();
    const timer = setInterval(run, 15000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    const w = Platform.OS === 'web' && typeof window !== 'undefined' ? window : null;
    w?.addEventListener('online', run);
    w?.addEventListener('offline', run);
    return () => {
      alive = false;
      clearInterval(timer);
      sub.remove();
      w?.removeEventListener('online', run);
      w?.removeEventListener('offline', run);
    };
  }, []);
  return online;
}
