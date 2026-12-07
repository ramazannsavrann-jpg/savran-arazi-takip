import { tr } from '@savran/i18n';

type ErrorKey = keyof typeof tr.auth.errors;

/** Hata anahtarını Türkçe metne çevirir; bilinmeyen anahtar → genel hata. */
export function errorText(key: string): string {
  return key in tr.auth.errors ? tr.auth.errors[key as ErrorKey] : tr.auth.errors.unknown;
}
