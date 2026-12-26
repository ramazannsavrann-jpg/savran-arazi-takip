import { isLang, langFormats, pickLang, setAreaUnit, setLang, type Lang } from '@savran/i18n';
import {
  areaUnitFor,
  deviceTimeZone,
  pickDayZone,
  regionOfLocale,
  setDayZone,
  setFormats,
  usesPounds,
  type AreaUnit,
} from '@savran/shared';

/** Site dili: seçilen dil (bu tarayıcıda saklanır), yoksa tarayıcının dili; hazır değilse İngilizce (KARARLAR 88). */
const KEY = 'savran.lang';

function saved(key = KEY): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveLanguage(l: Lang): void {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // Saklanamazsa giriş ekranı tarayıcının dilinde açılır.
  }
}
export const savedLanguage = (): Lang | null => {
  const s = saved();
  return isLang(s) ? s : null;
};

/** Ekran çizilmeden önce bir kez çağrılır. `page`: adresi dilini belirleyen sayfa (tanıtım). */
export function startLanguage(page: Lang | null = null): void {
  const s = page ?? saved();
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

const UNIT_KEY = 'savran.areaUnit';

/** Bayinin ülkesi öğrenilince, bayi ekranları çizilmeden önce çağrılır (KARARLAR 107). Türkiye'de hep dekar. */
export function applyCountryUnit(country: string): void {
  const unit = areaUnitFor(country, saved(UNIT_KEY));
  setAreaUnit(unit, usesPounds(country, unit));
  setFormats(langFormats());
}

export function changeAreaUnit(unit: AreaUnit): void {
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch {
    return;
  }
  window.location.reload();
}
