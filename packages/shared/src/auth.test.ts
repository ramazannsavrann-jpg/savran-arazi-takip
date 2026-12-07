import { describe, expect, it } from 'vitest';
import {
  authErrorKey,
  isValidEmail,
  normalizeEmail,
  normalizeOtp,
  passwordProblem,
  PASSWORD_MIN_LENGTH,
} from './auth';

describe('normalizeEmail / isValidEmail', () => {
  it('boşlukları atar, küçük harfe çevirir', () => {
    expect(normalizeEmail('  Ali.Veli@Ornek.COM ')).toBe('ali.veli@ornek.com');
  });
  it.each(['ali@ornek.com', 'a.b+c@alt.ornek.com.tr'])('geçerli: %s', (e) => {
    expect(isValidEmail(e)).toBe(true);
  });
  it.each(['', 'ali', 'ali@', '@ornek.com', 'ali@ornek', 'ali veli@ornek.com'])('geçersiz: %s', (e) => {
    expect(isValidEmail(e)).toBe(false);
  });
});

describe('passwordProblem', () => {
  it(`en az ${PASSWORD_MIN_LENGTH} karakter ister`, () => {
    expect(passwordProblem('1234567')).toBe('too_short');
    expect(passwordProblem('12345678')).toBeNull();
  });
  it('boş şifre', () => {
    expect(passwordProblem('')).toBe('empty');
  });
});

describe('normalizeOtp', () => {
  it('boşluk ve tireleri atar, 6 haneyi kabul eder', () => {
    expect(normalizeOtp(' 123 456 ')).toBe('123456');
    expect(normalizeOtp('123-456')).toBe('123456');
  });
  it('6 haneli olmayanı reddeder', () => {
    expect(normalizeOtp('12345')).toBeNull();
    expect(normalizeOtp('12345a')).toBeNull();
  });
  it('Türkçe/Arapça rakam klavyesinden gelen rakamları çevirir', () => {
    expect(normalizeOtp('١٢٣٤٥٦')).toBe('123456');
  });
});

describe('authErrorKey', () => {
  it.each([
    [{ code: 'invalid_credentials', message: 'Invalid login credentials' }, 'invalid_credentials'],
    [{ code: 'email_not_confirmed' }, 'email_not_confirmed'],
    [{ code: 'user_already_exists' }, 'user_already_exists'],
    [{ code: 'email_exists' }, 'user_already_exists'],
    [{ code: 'weak_password' }, 'weak_password'],
    [{ code: 'same_password' }, 'same_password'],
    [{ code: 'over_email_send_rate_limit' }, 'rate_limited'],
    [{ code: 'over_request_rate_limit' }, 'rate_limited'],
    [{ status: 429 }, 'rate_limited'],
    [{ code: 'otp_expired', message: 'Token has expired or is invalid' }, 'code_invalid'],
    [{ name: 'AuthRetryableFetchError', message: 'Failed to fetch' }, 'network'],
    [{ message: 'Network request failed' }, 'network'],
    [{ code: 'signup_disabled' }, 'unknown'],
    [null, 'unknown'],
  ])('%j → %s', (err, key) => {
    expect(authErrorKey(err)).toBe(key);
  });
});
