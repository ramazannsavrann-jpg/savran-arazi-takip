/**
 * Giriş/kayıt için ortak (mobil + web) doğrulama ve hata eşleme.
 * Ekran metinleri @savran/i18n içindedir (tr.auth.errors[key]); burada yalnız anahtar üretilir.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function isValidEmail(input: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(input));
}

export type PasswordProblem = 'empty' | 'too_short';

export function passwordProblem(password: string): PasswordProblem | null {
  if (!password) return 'empty';
  if (password.length < PASSWORD_MIN_LENGTH) return 'too_short';
  return null;
}

/** "123 456", "123-456" ve Arapça-Hint rakamlarını "123456" yapar; 6 hane değilse null. */
export function normalizeOtp(input: string): string | null {
  const digits = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\s-]/g, '');
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(digits) ? digits : null;
}

export const AUTH_ERROR_KEYS = [
  'invalid_credentials',
  'email_not_confirmed',
  'user_already_exists',
  'weak_password',
  'same_password',
  'rate_limited',
  'code_invalid',
  'network',
  'unknown',
] as const;
export type AuthErrorKey = (typeof AUTH_ERROR_KEYS)[number];

type AuthErrorLike = { code?: string; status?: number; name?: string; message?: string } | null | undefined;

/** Supabase Auth hatasını kullanıcıya gösterilecek Türkçe mesajın anahtarına çevirir. */
export function authErrorKey(error: AuthErrorLike): AuthErrorKey {
  if (!error) return 'unknown';
  const code = error.code ?? '';
  const message = (error.message ?? '').toLowerCase();
  switch (code) {
    case 'invalid_credentials':
      return 'invalid_credentials';
    case 'email_not_confirmed':
      return 'email_not_confirmed';
    case 'user_already_exists':
    case 'email_exists':
      return 'user_already_exists';
    case 'weak_password':
      return 'weak_password';
    case 'same_password':
      return 'same_password';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'rate_limited';
    case 'otp_expired':
    case 'otp_disabled':
      return 'code_invalid';
  }
  if (error.status === 429) return 'rate_limited';
  if (error.name === 'AuthRetryableFetchError' || /network|failed to fetch|fetch failed/.test(message)) {
    return 'network';
  }
  return 'unknown';
}
