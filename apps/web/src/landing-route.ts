import { isLang, type Lang } from '@savran/i18n';
import { currentPath } from './route';

/** Tanıtım sayfasının adresi mi: "/" Türkçe, "/en/", "/es/" … öteki diller. */
export function landingLang(): Lang | null {
  const p = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (p === '') return 'tr';
  return isLang(p) && p !== 'tr' ? p : null;
}

/** Saklı oturum var mı (Supabase "sb-…-auth-token"): varsa tanıtım hiç gösterilmeden panel beklenir. */
function hasStoredSession(): boolean {
  try {
    return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k));
  } catch {
    return false;
  }
}

/** Google girişinden dönüş (?code=…, ?error=… ya da #access_token=…). */
export const returningFromLogin = (): boolean => /[?&](code|error)=/.test(window.location.search);

/**
 * Açılışta tanıtım mı çizilecek. index.html'deki kısa betik aynı koşulla hazır HTML'i gizler
 * (scripts/build-landing.mjs, HIDE_SCRIPT); biri değişirse öteki de değişmeli.
 */
export const startsWithLanding = (): boolean =>
  landingLang() !== null && currentPath().length === 0 && !hasStoredSession() && !returningFromLogin();
