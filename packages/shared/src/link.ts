/**
 * Çiftçi bağlantı kodu (Faz 10): bayi 4 rakamlı kod üretir; çiftçi kodu uygulamaya yazar,
 * QR'ı okutur ya da bağlantıya dokunur. Kod 30 dakika geçerli ve tek kullanımlık (sunucu denetler).
 */
export const SITE_URL = 'https://arazi.aisaasavran.com';
export const APP_SCHEME = 'savranarazi';

/** Kod 4 rakam (Ramazan). Kullanıcının yazdığını sadeleştirir: " 48 29 " → "4829". 4 rakam değilse null. */
export const LINK_CODE_LENGTH = 4;

export function normalizeLinkCode(input: string | null | undefined): string | null {
  const digits = (input ?? '').replace(/\D/g, '');
  return digits.length === LINK_CODE_LENGTH ? digits : null;
}

/** Ekranda okunaklı: "4829" → "4 8 2 9" (büyük yazıda rakamlar ayrı okunur). */
export function formatLinkCode(code: string): string {
  const c = normalizeLinkCode(code);
  return c ? c.split('').join(' ') : code;
}

/** QR ve WhatsApp'ta paylaşılan bağlantı (web sayfası uygulamaya yönlendirir). */
export function linkCodeUrl(code: string): string {
  return `${SITE_URL}/baglan?kod=${encodeURIComponent(normalizeLinkCode(code) ?? code)}`;
}

/** Uygulamayı doğrudan kod ekranında açan adres. */
export function linkCodeAppUrl(code: string): string {
  return `${APP_SCHEME}://baglan?kod=${encodeURIComponent(normalizeLinkCode(code) ?? code)}`;
}

export type LinkCodeError =
  | 'invalid_code'
  | 'code_expired'
  | 'too_many_attempts'
  | 'farmer_taken'
  | 'dealer_linked'
  | 'not_allowed'
  | 'network'
  | 'unknown';
