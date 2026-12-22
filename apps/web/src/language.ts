import { isLang, langFormats, pickLang, setLang, type Lang } from '@savran/i18n';
import { deviceTimeZone, pickDayZone, regionOfLocale, setDayZone, setFormats } from '@savran/shared';

/** Site dili: seçilen dil (bu tarayıcıda saklanır), yoksa tarayıcının dili; hazır değilse İngilizce (KARARLAR 88). */
const KEY = 'savran.lang';

function saved(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Ekran çizilmeden önce bir kez çağrılır. */
export function startLanguage(): void {
  const s = saved();
  const region = regionOfLocale(navigator.language) ?? (navigator.language.startsWith('tr') ? 'TR' : null);
  setDayZone(pickDayZone(region, deviceTimeZone()));
  const l = isLang(s) ? s : pickLang(navigator.languages);
  setLang(l);
  setFormats(langFormats());
  document.documentElement.lang = l;
}

export function changeLanguage(l: Lang): void {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    return; // Saklanamazsa sayfa yeniden açılınca yine eski dil gelirdi.
  }
  window.location.reload();
}
