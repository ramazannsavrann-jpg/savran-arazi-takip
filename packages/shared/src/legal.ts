/** Herkese açık bilgi sayfaları (docs/magaza/*.md'den derlenir: scripts/build-legal.mjs). */
import { SITE_URL } from './link';

export const LEGAL_URLS = {
  privacy: `${SITE_URL}/gizlilik`,
  kvkk: `${SITE_URL}/kvkk`,
  terms: `${SITE_URL}/kosullar`,
  deleteAccount: `${SITE_URL}/hesap-sil`,
} as const;
