/** Herkese açık bilgi sayfaları (docs/magaza/*.md'den derlenir: scripts/build-legal.mjs). */
import { SITE_URL } from './link';

export type LegalPage = 'privacy' | 'terms' | 'support';
const TR: Record<LegalPage, string> = { privacy: 'gizlilik', terms: 'kosullar', support: 'destek' };

/** Sayfanın ekrandaki dildeki yolu: /gizlilik · /privacy · /es/privacy. */
export function legalPath(page: LegalPage, lang: string): string {
  return lang === 'tr' ? `/${TR[page]}` : lang === 'en' ? `/${page}` : `/${lang}/${page}`;
}
export const legalUrl = (page: LegalPage, lang: string): string => SITE_URL + legalPath(page, lang);
/** KVKK metni yalnız Türkçedir. */
export const KVKK_URL = `${SITE_URL}/kvkk`;
