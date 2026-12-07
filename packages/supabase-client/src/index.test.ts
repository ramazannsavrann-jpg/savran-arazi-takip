import { describe, expect, it } from 'vitest';
import { assertPublishableKey } from './index';

function fakeJwt(payload: object): string {
  const enc = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${enc({ alg: 'HS256' })}.${enc(payload)}.imza`;
}

describe('assertPublishableKey', () => {
  it('publishable anahtarı kabul eder', () => {
    expect(() => assertPublishableKey('sb_publishable_abc')).not.toThrow();
    expect(() => assertPublishableKey(fakeJwt({ role: 'anon' }))).not.toThrow();
  });
  it('secret ve service_role anahtarlarını reddeder', () => {
    expect(() => assertPublishableKey('sb_secret_abc')).toThrow();
    expect(() => assertPublishableKey(fakeJwt({ role: 'service_role' }))).toThrow(/service_role/);
  });
  it('boş anahtarı reddeder', () => {
    expect(() => assertPublishableKey('')).toThrow();
  });
});
